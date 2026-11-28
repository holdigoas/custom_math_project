package handler

import (
	"encoding/json"
	"errors"
	"io"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gofiber/fiber/v3"
)

type fakeIssuer struct{ err error }

func (f fakeIssuer) Issue(string) (string, error) { return "token-de-prueba", f.err }
func (fakeIssuer) TTL() time.Duration             { return time.Hour }

func postLogin(t *testing.T, issuer TokenIssuer, body string) (int, []byte) {
	t.Helper()

	app := fiber.New()
	app.Post("/auth/login", NewAuthHandler(issuer, "admin", "clave-correcta").Login)

	req := httptest.NewRequest("POST", "/auth/login", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	data, _ := io.ReadAll(resp.Body)
	return resp.StatusCode, data
}

func TestLogin_OK(t *testing.T) {
	status, body := postLogin(t, fakeIssuer{}, `{"username":"admin","password":"clave-correcta"}`)
	if status != 200 {
		t.Fatalf("status %d, cuerpo: %s", status, body)
	}
	var res LoginResponse
	if err := json.Unmarshal(body, &res); err != nil {
		t.Fatal(err)
	}
	if res.Token != "token-de-prueba" || res.TokenType != "Bearer" || res.ExpiresIn != 3600 {
		t.Fatalf("respuesta inesperada: %+v", res)
	}
}

func TestLogin_Errores(t *testing.T) {
	cases := []struct {
		name   string
		issuer TokenIssuer
		body   string
		status int
		code   string
	}{
		{"clave incorrecta", fakeIssuer{}, `{"username":"admin","password":"mala"}`, 401, "INVALID_CREDENTIALS"},
		{"usuario incorrecto", fakeIssuer{}, `{"username":"otro","password":"clave-correcta"}`, 401, "INVALID_CREDENTIALS"},
		{"campos vacíos", fakeIssuer{}, `{}`, 401, "INVALID_CREDENTIALS"},
		{"json inválido", fakeIssuer{}, `{"username":`, 400, "INVALID_JSON"},
		{"falla al emitir", fakeIssuer{err: errors.New("boom")}, `{"username":"admin","password":"clave-correcta"}`, 500, "INTERNAL_ERROR"},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			status, body := postLogin(t, tc.issuer, tc.body)
			if status != tc.status {
				t.Fatalf("se esperaba %d, se obtuvo %d", tc.status, status)
			}
			var res ErrorResponse
			if err := json.Unmarshal(body, &res); err != nil {
				t.Fatal(err)
			}
			if res.Error.Code != tc.code {
				t.Fatalf("se esperaba %s, se obtuvo %s", tc.code, res.Error.Code)
			}
		})
	}
}
