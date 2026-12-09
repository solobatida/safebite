# Flujo de trabajo Safe Bite (web + git)

Actualizado: **9 dic 2026**.

## Ramas

| Rama | Rol |
|------|-----|
| **`main`** | Branch **principal** / producción (código listo para publicar). |
| **`develop`** | Branch de **trabajo diario**. Aquí van features y fixes hasta validarlos. |
| **`gh-pages`** | Solo el sitio estático publicado en GitHub Pages (no trabajar código aquí). |

## Entornos

| Entorno | URL | Cuándo |
|---------|-----|--------|
| **Prueba** | https://solobatida-safebite.expo.app (Expo Hosting / preview EAS) | Tras trabajar en `develop`: deploy de **prueba**. **No** es el dominio público. |
| **Producción** | https://safebiteintolerance.com (+ www, QR) | Solo cuando lo digas **explícitamente**, después de merge a `main`. |

Hosting producción actual: **GitHub Pages** + DNS en Cloudflare (sin proxy). El dominio se registra en Squarespace.

## Plan de acción (orden fijo)

1. Trabajar y commits en **`develop`**.
2. Desplegar a **entorno de prueba** (Expo) para revisar. **No publicar** el dominio.
3. Cuando esté bien, **tú** pides merge `develop` → `main` (el agente **pide confirmación** antes).
4. Solo si lo dices **explícitamente**, publicar producción (actualizar GitHub Pages / dominio).

## Reglas duras para el agente

- **No publicar** producción (`safebiteintolerance.com` / `gh-pages`) si no lo pides con palabras claras.
- **No mergear** a `main` sin confirmación explícita en ese momento.
- **No push** a remoto sin que lo pidas (salvo que en ese mensaje lo indiques).
- Operaciones importantes (merge a `main`, publish prod, hacer el repo privado/público, cambiar DNS/nameservers): **siempre preguntar confirmación** antes de ejecutar.
- Deploy a **prueba** (Expo) sí se puede hacer cuando digas “despliega a prueba / preview”, sin tocar el dominio.

## Resumen en una frase

`develop` → prueba en Expo → (tu OK) merge a `main` → (tu OK) publicar dominio.
