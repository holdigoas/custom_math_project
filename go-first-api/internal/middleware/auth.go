// Package middleware contiene los filtros HTTP que se ejecutan antes de los handlers.
package middleware

import (
	"strings"

	"github.com/gofiber/fiber/v3"
)

// TokenParser verifica un token y devuelve el usuario. Es una interfaz
// para poder reemplazarla por una versión falsa en los tests.
type TokenParser interface {
	Parse(token string) (string, error)
}

// RequireJWT exige un encabezado "Authorization: Bearer <token>" válido.
// Si no lo hay, responde 401 con el formato de error uniforme de la API.
func RequireJWT(parser TokenParser) func(fiber.Ctx) error {
	return func(c fiber.Ctx) error {
		scheme, token, found := strings.Cut(c.Get("Authorization"), " ")
		token = strings.TrimSpace(token)
		if !found || !strings.EqualFold(scheme, "Bearer") || token == "" {
			return unauthorized(c, "falta el encabezado Authorization: Bearer <token>")
		}

		user, err := parser.Parse(token)
		if err != nil {
			return unauthorized(c, "token inválido o vencido")
		}

		c.Locals("user", user)
		return c.Next()
	}
}

func unauthorized(c fiber.Ctx, message string) error {
	c.Set("WWW-Authenticate", "Bearer")
	return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
		"error": fiber.Map{"code": "UNAUTHORIZED", "message": message},
	})
}
