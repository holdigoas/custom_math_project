package auth

import (
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const secret = "un-secreto-de-prueba-con-mas-de-32-caracteres"

func newService(t *testing.T, secret string) *Service {
	t.Helper()
	s, err := NewService(secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestNewService_SecretoCorto(t *testing.T) {
	if _, err := NewService("corto", time.Hour); err == nil {
		t.Fatal("un secreto corto debe rechazarse")
	}
}

func TestIssueYParse(t *testing.T) {
	s := newService(t, secret)
	token, err := s.Issue("admin")
	if err != nil {
		t.Fatal(err)
	}
	subject, err := s.Parse(token)
	if err != nil {
		t.Fatalf("el token recién emitido debe ser válido: %v", err)
	}
	if subject != "admin" {
		t.Fatalf("usuario inesperado: %s", subject)
	}
}

func TestParse_TokenVencido(t *testing.T) {
	old := newService(t, secret)
	old.now = func() time.Time { return time.Now().Add(-2 * time.Hour) } // emitido hace 2 horas
	token, _ := old.Issue("admin")

	if _, err := newService(t, secret).Parse(token); err != ErrInvalidToken {
		t.Fatalf("un token vencido debe rechazarse, se obtuvo %v", err)
	}
}

func TestParse_OtroSecreto(t *testing.T) {
	token, _ := newService(t, "otro-secreto-distinto-de-mas-de-32-caracteres").Issue("admin")
	if _, err := newService(t, secret).Parse(token); err != ErrInvalidToken {
		t.Fatalf("un token firmado con otro secreto debe rechazarse, se obtuvo %v", err)
	}
}

func TestParse_TokenManipulado(t *testing.T) {
	s := newService(t, secret)
	token, _ := s.Issue("admin")

	parts := strings.Split(token, ".")
	parts[1] = parts[1] + "x" // alteramos el contenido, la firma deja de coincidir
	if _, err := s.Parse(strings.Join(parts, ".")); err != ErrInvalidToken {
		t.Fatalf("un token manipulado debe rechazarse, se obtuvo %v", err)
	}
}

func TestParse_AlgoritmoNone(t *testing.T) {
	claims := jwt.RegisteredClaims{
		Issuer:    issuer,
		Subject:   "admin",
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
	}
	token, err := jwt.NewWithClaims(jwt.SigningMethodNone, claims).SignedString(jwt.UnsafeAllowNoneSignatureType)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := newService(t, secret).Parse(token); err != ErrInvalidToken {
		t.Fatalf("un token sin firma (alg none) debe rechazarse, se obtuvo %v", err)
	}
}

func TestParse_Basura(t *testing.T) {
	for _, raw := range []string{"", "abc", "a.b.c"} {
		if _, err := newService(t, secret).Parse(raw); err != ErrInvalidToken {
			t.Fatalf("%q debe rechazarse, se obtuvo %v", raw, err)
		}
	}
}
