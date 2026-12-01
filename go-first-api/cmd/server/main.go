package main

import (
	"log"
	"os"
	"time"

	"github.com/gofiber/fiber/v3"

	"go-first-api/internal/auth"
	"go-first-api/internal/client"
	"go-first-api/internal/handler"
	"go-first-api/internal/middleware"
)

// getEnv lee una variable de entorno o devuelve un valor por defecto.
func getEnv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

// mustEnv exige una variable de entorno: si falta, el servidor no arranca.
// Así nunca corremos sin protección por un descuido de configuración.
func mustEnv(key string) string {
	value := os.Getenv(key)
	if value == "" {
		log.Fatalf("falta la variable de entorno obligatoria %s", key)
	}
	return value
}

func main() {
	// Seguridad: los secretos vienen del entorno, nunca del código.
	authService, err := auth.NewService(mustEnv("JWT_SECRET"), time.Hour)
	if err != nil {
		log.Fatal(err)
	}
	authHandler := handler.NewAuthHandler(authService, mustEnv("AUTH_USERNAME"), mustEnv("AUTH_PASSWORD"))

	app := fiber.New(fiber.Config{
		BodyLimit: 1 * 1024 * 1024, // 1 MB máximo por petición
	})

	// Ruta principal (comprobar que el servidor está activo)
	app.Get("/home", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok", "data": "running"})
	})

	// Ruta login
	app.Post("/auth/login", authHandler.Login)

	// Dfiniendo el cliente API de Node:
	// - 5 s por intento
	// - 2 reintentos
	// - espera base de 200 ms.
	nodeClient := client.NewNodeClient(
		getEnv("NODE_API_URL", "http://localhost:3001"),
		5*time.Second,
		2,
		200*time.Millisecond,
	)

	// Rutas protegidas: todo lo que cuelga de /api/v1 exige un JWT válido.
	qrHandler := handler.NewQRHandler(nodeClient)
	api := app.Group("/api/v1")
	api.Use(middleware.RequireJWT(authService))
	api.Post("/qr", qrHandler.Decompose)

	// corriendo servidor
	port := getEnv("PORT", "3000")
	log.Fatal(app.Listen(":" + port))
}
