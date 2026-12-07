package resolvers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"graphql-pkm/internal/ai"
	"graphql-pkm/internal/database"
	"graphql-pkm/internal/gql/generated"
	"graphql-pkm/internal/service"

	"github.com/99designs/gqlgen/graphql/handler"
)

func TestNoteEnrichmentErrorAndRetryThroughGraphQL(t *testing.T) {
	var failCalls atomic.Bool
	failCalls.Store(true)

	aiSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if failCalls.Load() {
			w.WriteHeader(http.StatusTooManyRequests)
			_, _ = w.Write([]byte(`{"error":{"message":"Rate limit reached"}}`))
			return
		}
		var req struct {
			Messages []struct {
				Content string `json:"content"`
			} `json:"messages"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		prompt := ""
		if len(req.Messages) > 0 {
			prompt = req.Messages[len(req.Messages)-1].Content
		}
		reply := "GraphQL summary."
		if strings.Contains(prompt, "JSON array") {
			reply = `["graphql", "retry"]`
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]interface{}{
			"choices": []map[string]interface{}{
				{"message": map[string]string{"role": "assistant", "content": reply}},
			},
		})
	}))
	defer aiSrv.Close()

	db := database.NewMemoryDB()
	aiClient := ai.NewClientWithConfig(ai.ClientConfig{
		Enabled: true,
		BaseURL: aiSrv.URL + "/v1",
		Model:   "test-model",
		Timeout: 5 * time.Second,
	})
	noteSvc := service.NewNoteService(db, aiClient)
	aiSvc := service.NewAIService(aiClient, nil, noteSvc)
	searchSvc := service.NewSearchService(noteSvc, aiSvc)
	settingsSvc := service.NewAISettingsService(db, aiClient, service.AISettingsDefaults{})

	srv := handler.NewDefaultServer(generated.NewExecutableSchema(generated.Config{
		Resolvers: NewResolver(noteSvc, searchSvc, settingsSvc),
	}))

	execGQL := func(query string, vars map[string]any) map[string]any {
		t.Helper()
		payload, _ := json.Marshal(map[string]any{"query": query, "variables": vars})
		req := httptest.NewRequest(http.MethodPost, "/query", bytes.NewReader(payload))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		srv.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("HTTP %d: %s", rec.Code, rec.Body.String())
		}
		var resp map[string]any
		if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
			t.Fatalf("decode response: %v", err)
		}
		if errs, ok := resp["errors"]; ok {
			t.Fatalf("unexpected GraphQL errors: %v", errs)
		}
		return resp["data"].(map[string]any)
	}

	note, err := noteSvc.CreateNote("Rate Limited Note", "Some content", nil)
	if err != nil {
		t.Fatalf("CreateNote: %v", err)
	}
	noteSvc.FlushPendingEnrichment(3 * time.Second)

	// Wait for the background worker to finish and store the error.
	var gotErr string
	deadline := time.Now().Add(3 * time.Second)
	for time.Now().Before(deadline) {
		data := execGQL(
			`query GetNote($id: ID!) { note(id: $id) { id summary keyConcepts enrichmentError } }`,
			map[string]any{"id": note.ID},
		)
		noteMap := data["note"].(map[string]any)
		if msg, ok := noteMap["enrichmentError"].(string); ok && msg != "" {
			gotErr = msg
			break
		}
		time.Sleep(15 * time.Millisecond)
	}
	if !strings.Contains(strings.ToLower(gotErr), "rate limit") {
		t.Fatalf("expected rate limit enrichmentError from GraphQL, got %q", gotErr)
	}

	// Recover AI and trigger retryNoteEnrichment through GraphQL.
	failCalls.Store(false)
	retryData := execGQL(
		`mutation Retry($id: ID!) { retryNoteEnrichment(id: $id) { id enrichmentError } }`,
		map[string]any{"id": note.ID},
	)
	retried := retryData["retryNoteEnrichment"].(map[string]any)
	if retried["enrichmentError"] != nil {
		t.Fatalf("expected retryNoteEnrichment to clear error, got %v", retried["enrichmentError"])
	}

	deadline = time.Now().Add(3 * time.Second)
	for time.Now().Before(deadline) {
		data := execGQL(
			`query GetNote($id: ID!) { note(id: $id) { id summary keyConcepts enrichmentError } }`,
			map[string]any{"id": note.ID},
		)
		noteMap := data["note"].(map[string]any)
		if noteMap["summary"] == "GraphQL summary." && noteMap["enrichmentError"] == nil {
			return
		}
		time.Sleep(15 * time.Millisecond)
	}
	t.Fatalf("timed out waiting for GraphQL retryNoteEnrichment to populate summary")
}

func TestCheckRelationshipThroughGraphQL(t *testing.T) {
	var aiReply atomic.Value
	aiReply.Store("Both notes describe the same GraphQL PKM storage pipeline.")

	aiSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		reply, _ := aiReply.Load().(string)
		_ = json.NewEncoder(w).Encode(map[string]interface{}{
			"choices": []map[string]interface{}{
				{"message": map[string]string{"role": "assistant", "content": reply}},
			},
		})
	}))
	defer aiSrv.Close()

	db := database.NewMemoryDB()
	aiClient := ai.NewClientWithConfig(ai.ClientConfig{
		Enabled: true,
		BaseURL: aiSrv.URL + "/v1",
		Model:   "test-model",
		Timeout: 5 * time.Second,
	})
	noteSvc := service.NewNoteService(db, aiClient)
	aiSvc := service.NewAIService(aiClient, nil, noteSvc)
	searchSvc := service.NewSearchService(noteSvc, aiSvc)
	settingsSvc := service.NewAISettingsService(db, aiClient, service.AISettingsDefaults{})

	srv := handler.NewDefaultServer(generated.NewExecutableSchema(generated.Config{
		Resolvers: NewResolver(noteSvc, searchSvc, settingsSvc),
	}))

	noteA, err := noteSvc.CreateNote("SQLite Storage", "Persists notes locally in SQLite.", nil)
	if err != nil {
		t.Fatalf("CreateNote A: %v", err)
	}
	noteB, err := noteSvc.CreateNote("GraphQL API", "Serves notes stored in SQLite over /query.", nil)
	if err != nil {
		t.Fatalf("CreateNote B: %v", err)
	}

	payload, _ := json.Marshal(map[string]any{
		"query": `query CheckRelationship($noteIDA: ID!, $noteIDB: ID!) { checkRelationship(noteIDA: $noteIDA, noteIDB: $noteIDB) }`,
		"variables": map[string]any{
			"noteIDA": noteA.ID,
			"noteIDB": noteB.ID,
		},
	})
	req := httptest.NewRequest(http.MethodPost, "/query", bytes.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("HTTP %d: %s", rec.Code, rec.Body.String())
	}

	var resp map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if errs, ok := resp["errors"]; ok {
		t.Fatalf("unexpected GraphQL errors: %v", errs)
	}
	data := resp["data"].(map[string]any)
	got, _ := data["checkRelationship"].(string)
	if !strings.Contains(got, "GraphQL PKM storage pipeline") {
		t.Fatalf("unexpected checkRelationship output: %q", got)
	}
}
