package handler

import (
	"crypto/sha256"
	"crypto/subtle"
	"log"
	"time"

	"github.com/gofiber/fiber/v3"
)

// TokenIssuer es lo único que el handler necesita saber del servicio de tokens.
type TokenIssuer interface {
	Issue(subject string) (string, error)
	TTL() time.Duration
}

// LoginRequest es el JSON que recibe POST /auth/login.
type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// LoginResponse es el JSON que devuelve un login exitoso.
type LoginResponse struct {
	Token     string `json:"token"`
	TokenType string `json:"tokenType"`
	ExpiresIn int    `json:"expiresIn"` // segundos
}

// AuthHandler maneja el inicio de sesión.
type AuthHandler struct {
	issuer   TokenIssuer
	username string
	password string
}

// NewAuthHandler crea el handler con las credenciales válidas (usuario de demostración).
func NewAuthHandler(issuer TokenIssuer, username, password string) *AuthHandler {
	return &AuthHandler{issuer: issuer, username: username, password: password}
}

// Login responde a POST /auth/login.
func (h *AuthHandler) Login(c fiber.Ctx) error {
	var req LoginRequest
	if err := c.Bind().Body(&req); err != nil {
		return sendError(c, fiber.StatusBadRequest, "INVALID_JSON",
			"el cuerpo debe ser un JSON con la forma {\"username\": \"...\", \"password\": \"...\"}")
	}

	// Se comparan ambos campos siempre (sin cortar al primer error) y en tiempo constante.
	userOK := equal(req.Username, h.username)
	passOK := equal(req.Password, h.password)
	if !(userOK && passOK) {
		return sendError(c, fiber.StatusUnauthorized, "INVALID_CREDENTIALS", "credenciales inválidas")
	}

	token, err := h.issuer.Issue(req.Username)
	if err != nil {
		log.Printf("error al emitir el token: %v", err)
		return sendError(c, fiber.StatusInternalServerError, "INTERNAL_ERROR", "no se pudo emitir el token")
	}

	return c.JSON(LoginResponse{
		Token:     token,
		TokenType: "Bearer",
		ExpiresIn: int(h.issuer.TTL().Seconds()),
	})
}

// equal compara dos textos en tiempo constante. Se hashean antes para que el
// largo del texto tampoco se pueda deducir midiendo tiempos.
func equal(a, b string) bool {
	ha, hb := sha256.Sum256([]byte(a)), sha256.Sum256([]byte(b))
	return subtle.ConstantTimeCompare(ha[:], hb[:]) == 1
}
