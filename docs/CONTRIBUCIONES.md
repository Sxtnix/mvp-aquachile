# Contribuciones individuales

## Cómo verificar

El historial del repositorio es la fuente de verdad:

```bash
git shortlog -sne --all
git log --format='%h %ad %an %s' --date=short
git log --stat
```

La salida cruda de `git shortlog` está en
[`evidencias/contribuciones.txt`](evidencias/contribuciones.txt).

## Registro actual

El historial de este repositorio registra **un único autor**:

| Autor | Correos usados en commits | Rol |
|---|---|---|
| Diego Andrés Díaz H. | `di.diazh@duocuc.cl`, `Sxtnix@users.noreply.github.com` | Desarrollo full stack, pruebas, documentación y despliegue |

Las variantes `Sxtnix` y `Diego Andres` corresponden a la misma persona. No se
atribuyen aportes a integrantes que no aparecen en Git.

## Alcance desarrollado

- Backend Node.js/Express, esquema PGlite/PostgreSQL, autenticación JWT,
  validación de dominio corporativo y Entra ID simulado.
- Postulaciones con currículum, carpeta privada, informes y transcripciones.
- Frontend React: dashboard, candidatos, ofertas, solicitudes, Kanban, panel de
  jefatura con indicadores, carpeta privada y tutorial guiado.
- Integraciones Groq y Resend, pruebas automatizadas, cobertura y documentación.

## Evidencia por tipo de cambio

| Área | Archivos principales | Pruebas |
|---|---|---|
| Autenticación y Entra ID | `backend/src/routes/auth.js`, `src/pages/LoginPage.jsx` | `backend/tests/auth.test.js`, `LoginPage.test.jsx` |
| Carpeta privada | `backend/src/routes/postulaciones.js`, `backend/src/services/cv.js`, `src/components/CarpetaPrivada.jsx` | `postulaciones.test.js`, `PostulacionesPage.test.jsx` |
| Tutorial | `src/components/TutorialGuiado.jsx`, `src/components/Layout.jsx` | `TutorialGuiado.test.jsx` |
| Indicadores de jefatura | `src/components/PanelJefatura.jsx`, `src/pages/DashboardPage.jsx` | `PanelJefatura.test.jsx` |
| Documentación y evidencias | `readme.md`, `docs/*.md`, `docs/evidencias/*` | Salidas de cobertura y `git log` |

> Si en el futuro se incorporan otras personas al repositorio, deben registrar
> sus propios commits con su identidad y agregarse aquí con evidencia verificable.
