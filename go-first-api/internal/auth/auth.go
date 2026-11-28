// Package auth emite y verifica tokens JWT (HS256).
// No depende de HTTP: es lógica pura, fácil de probar.
package auth

import (
	"errors"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	issuer = "interseguro-go-api"

	// MinSecretLength es el largo mínimo del secreto de firma.
	MinSecretLength = 32
)

// ErrInvalidToken se devuelve ante cualquier token inválido, vencido o manipulado.
// No se distingue el motivo a propósito, para no dar pistas a un atacante.
var ErrInvalidToken = errors.New("token inválido o vencido")

// Service emite y verifica tokens.
type Service struct {
	secret []byte
	ttl    time.Duration
	now    func() time.Time // se puede reemplazar en tests
}

// NewService crea el servicio. Falla si el secreto es demasiado corto.
func NewService(secret string, ttl time.Duration) (*Service, error) {
	if len(secret) < MinSecretLength {
		return nil, fmt.Errorf("JWT_SECRET debe tener al menos %d caracteres", MinSecretLength)
	}
	return &Service{secret: []byte(secret), ttl: ttl, now: time.Now}, nil
}

// TTL devuelve la duración de los tokens emitidos.
func (s *Service) TTL() time.Duration { return s.ttl }

// Issue emite un token firmado para el usuario indicado.
func (s *Service) Issue(subject string) (string, error) {
	now := s.now()
	claims := jwt.RegisteredClaims{
		Issuer:    issuer,
		Subject:   subject,
		IssuedAt:  jwt.NewNumericDate(now),
		ExpiresAt: jwt.NewNumericDate(now.Add(s.ttl)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(s.secret)
}

// Parse verifica firma, algoritmo, emisor y vencimiento. Devuelve el usuario del token.
func (s *Service) Parse(raw string) (string, error) {
	claims := &jwt.RegisteredClaims{}
	token, err := jwt.ParseWithClaims(
		raw,
		claims,
		func(*jwt.Token) (any, error) { return s.secret, nil },
		jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}), // rechaza "none" y otros algoritmos
		jwt.WithIssuer(issuer),
		jwt.WithExpirationRequired(), // un token sin vencimiento no es válido
		jwt.WithTimeFunc(s.now),
	)
	if err != nil || !token.Valid || claims.Subject == "" {
		return "", ErrInvalidToken
	}
	return claims.Subject, nil
}
