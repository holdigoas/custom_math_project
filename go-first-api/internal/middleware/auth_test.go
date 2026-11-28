package middleware

import (
	"errors"
	"io"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v3"
)

type fakeParser struct{}

func (fakeParser) Parse(token string) (string, error) {
	if token == "valido" {
		return "admin", nil
	}
	return "", errors.New("inválido")
}

func call(t *testing.T, authorization string) (int, string) {
	t.Helper()

	app := fiber.New()
	app.Use(RequireJWT(fakeParser{}))
	app.Get("/privado", func(c fiber.Ctx) error { return c.SendString("ok") })

	req := httptest.NewRequest("GET", "/privado", nil)
	if authorization != "" {
		req.Header.Set("Authorization", authorization)
	}
	resp, err := app.Test(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(resp.Body)
	return resp.StatusCode, string(body)
}

func TestRequireJWT_Permite(t *testing.T) {
	if status, _ := call(t, "Bearer valido"); status != 200 {
		t.Fatalf("se esperaba 200, se obtuvo %d", status)
	}
}

func TestRequireJWT_Rechaza(t *testing.T) {
	cases := map[string]string{
		"sin encabezado":     "",
		"esquema incorrecto": "Basic valido",
		"sin token":          "Bearer ",
		"token inválido":     "Bearer falso",
	}
	for name, header := range cases {
		t.Run(name, func(t *testing.T) {
			status, body := call(t, header)
			if status != 401 {
				t.Fatalf("se esperaba 401, se obtuvo %d", status)
			}
			if !strings.Contains(body, "UNAUTHORIZED") {
				t.Fatalf("falta el código de error en la respuesta: %s", body)
			}
		})
	}
}
