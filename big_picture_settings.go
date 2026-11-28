//go:build windows

package main

import (
    "encoding/json"
    "fmt"
    "os"
    "path/filepath"
    "voyager/native/internal/heroaccent"
    "voyager/native/internal/jsonstore"
)

// Saved separately from global Settings to avoid changing a player's game
// library, Hero, custom loading layouts or streaming configuration.
type BigPictureOptions struct {
    View string `json:"view"` // grid | cartridge
    Background string `json:"background"` // hero | solid
    ButtonStyle string `json:"buttonStyle"` // auto | xbox | playstation (visual glyphs only)
    DefaultBackgroundHeroColor bool `json:"defaultBackgroundHeroColor"` // tint standard waves using selected Hero
    ScrollDirection string `json:"scrollDirection"` // vertical | horizontal
    Columns int `json:"columns"` // columns visible per page (1..8)
    Rows int `json:"rows"` // rows visible per page (1..4)
    IconSize int `json:"iconSize"` // displayed scale (80..180), 100%=old 80%
    CartridgeSpacing int `json:"cartridgeSpacing"` // gap in px (0..48)
    ShowTitle bool `json:"showTitle"`
    ShowPlatform bool `json:"showPlatform"`
    BlurBackground bool `json:"blurBackground"`
    Dim int `json:"dim"`
    ShowHeading bool `json:"showHeading"`
    ShowClock bool `json:"showClock"`
    ShowControls bool `json:"showControls"`
    AnimateWaves bool `json:"animateWaves"`
    GlowStrength int `json:"glowStrength"` // cartridge highlight, 0..100
    HeroBlur int `json:"heroBlur"` // blurred Hero radius in px, 0..40
}
func defaultBigPictureOptions() BigPictureOptions {
    return BigPictureOptions{
        View:"grid",Background:"hero",ButtonStyle:"auto",ShowTitle:true,ShowPlatform:true,
        BlurBackground:true,Dim:65,ScrollDirection:"vertical",Columns:4,Rows:2,IconSize:100,CartridgeSpacing:24,
        ShowHeading:true,ShowClock:true,ShowControls:true,AnimateWaves:true,GlowStrength:70,HeroBlur:25,
    }
}
func (o BigPictureOptions) normalized() BigPictureOptions {
    if o.View!="grid" && o.View!="cartridge" {o.View="grid"}
    if o.Background!="hero" && o.Background!="solid" {o.Background="hero"}
    if o.ButtonStyle!="auto" && o.ButtonStyle!="xbox" && o.ButtonStyle!="playstation" {o.ButtonStyle="auto"}
    if o.ScrollDirection!="vertical" && o.ScrollDirection!="horizontal" {o.ScrollDirection="vertical"}
    if o.Columns<=0 {o.Columns=4}
    if o.Columns>8 {o.Columns=8}
    if o.Rows<=0 {o.Rows=2}
    if o.Rows>4 {o.Rows=4}
    if o.IconSize<=0 {o.IconSize=100}
    if o.IconSize<80 {o.IconSize=80}
    if o.IconSize>180 {o.IconSize=180}
    o.IconSize=(o.IconSize+5)/10*10
    if o.CartridgeSpacing<0 {o.CartridgeSpacing=0}
    if o.CartridgeSpacing>48 {o.CartridgeSpacing=48}
    o.CartridgeSpacing=(o.CartridgeSpacing+2)/4*4
    if o.Dim<10 {o.Dim=10}
    if o.Dim>90 {o.Dim=90}
    if o.GlowStrength<0 {o.GlowStrength=0}
    if o.GlowStrength>100 {o.GlowStrength=100}
    o.GlowStrength=(o.GlowStrength+5)/10*10
    if o.HeroBlur<0 {o.HeroBlur=0}
    if o.HeroBlur>40 {o.HeroBlur=40}
    o.HeroBlur=(o.HeroBlur+2)/5*5
    return o
}
func bigPictureOptionsPath()string {
    return filepath.Join(rootDir,"bigpicture.json")
}
func loadBigPictureOptions()BigPictureOptions {
    config:=defaultBigPictureOptions()
    data,err:=os.ReadFile(bigPictureOptionsPath())
    if err!=nil{return config}
    if len(data)>64*1024 {return config}
    if json.Unmarshal(data,&config)!=nil{return defaultBigPictureOptions()}
    return config.normalized()
}
func (s *Studio) BigPictureOptions()BigPictureOptions {
    s.mu.Lock()
    defer s.mu.Unlock()
    return loadBigPictureOptions()
}
func (s *Studio) SaveBigPictureOptions(value BigPictureOptions)error {
    s.mu.Lock()
    defer s.mu.Unlock()
    value=value.normalized()
    data,err:=json.MarshalIndent(value,"","  ")
    if err!=nil{return err}
    return jsonstore.Write(bigPictureOptionsPath(),append(data,'\n'))
}

// BigPictureAccent returns the SAME dominant Hero accent as the native
// loading screen. Reuse its well-tested histogram rather than sampling
// blurred/scaled Hero pixels in the WebView. The UI caches results per game.
func (s *Studio) BigPictureAccent(id string) string {
    fallback:=func()string {return fmt.Sprintf("#%06X",heroaccent.Neutral&0xffffff)}
    if !validID.MatchString(id) {return fallback()}
    c,err:=readConfig(id)
    if err!=nil {return fallback()}
    path:=artworkPath(c,id,"hero")
    return fmt.Sprintf("#%06X",heroaccent.FromFile(path)&0xffffff)
}
