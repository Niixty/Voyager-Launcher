//go:build windows

package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestCategorySurvivesGameConfigSave(t *testing.T) {
	previous := rootDir
	rootDir = t.TempDir()
	defer func() { rootDir = previous }()
	c := gameConfig{Title: "Órbita", Platform: "Super Nintendo", Category: " Favoritos ",
		Mode: "executavel", ExecutablePath: `C:\Games\Orbit.exe`}
	if err := writeConfig("Orbit", c); err != nil { t.Fatal(err) }
	saved, err := readConfig("Orbit")
	if err != nil { t.Fatal(err) }
	if saved.Category != "Favoritos" || saved.Platform != "Super Nintendo" {
		t.Fatalf("categoria ou plataforma perdida: %+v", saved)
	}
	// An old game without a category remains valid and uses its platform in the UI.
	if err := os.WriteFile(filepath.Join(gameDir("Orbit"), "config.json"),
		[]byte(`{"title":"Órbita","platform":"Super Nintendo","mode":"executavel"}`), 0644); err != nil { t.Fatal(err) }
	old, err := readConfig("Orbit")
	if err != nil || old.Category != "" || old.Platform != "Super Nintendo" {
		t.Fatalf("jogo antigo não compatível: %+v, %v", old, err)
	}
}
