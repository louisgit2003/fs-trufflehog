
import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function sort(page: Page, labels: string[]) {
  const list = page.locator('.sortable > li')
  for (const [position, label] of labels.entries()) {
    for (let moves = 0; moves < labels.length; moves++) {
      if (await list.nth(position).getByText(label, { exact: true }).count()) break
      await page.getByRole('button', { name: label + ' nach oben verschieben', exact: true }).press('Enter')
    }
    await expect(list.nth(position)).toContainText(label)
  }
}

async function next(page: Page) {
  await expect(page.getByText(/Mission abgeschlossen ·/)).toBeVisible()
  await page.getByRole('link', { name: 'Nächste Mission' }).click()
}

test('Echter Supabase-Workshop: Admin, Zweierteam, sieben Missionen und Abschluss', async ({ page, browser }) => {
  const email = process.env.E2E_ADMIN_EMAIL
  const password = process.env.E2E_ADMIN_PASSWORD
  if (!email || !password) throw new Error('E2E_ADMIN_EMAIL und E2E_ADMIN_PASSWORD fehlen. Siehe docs/installation.md.')
  const admin = await page.context().newPage()
  await admin.goto('/admin')
  await admin.getByLabel('E-Mail').fill(email)
  await admin.getByLabel('Passwort').fill(password)
  await admin.getByRole('button', { name: 'Anmelden', exact: true }).click()
  await expect(admin.getByRole('heading', { name: 'Workshop-Leitstand' })).toBeVisible()
  await admin.getByLabel('Workshop-Name').fill('Nexora E2E ' + Date.now())
  await admin.getByRole('button', { name: 'Session erstellen' }).click()
  const codeElement = admin.getByLabel('Join-Code')
  await expect(codeElement).toContainText('NEXORA-')
  const code = (await codeElement.textContent())!
  await admin.getByLabel('Workshop-Phase').selectOption('4')
  await admin.getByRole('button', { name: 'Workshop starten' }).click()
  await expect(admin.getByRole('button', { name: 'Pausieren' })).toBeVisible()
  await admin.getByRole('button', { name: 'Pausieren' }).click()
  await admin.getByRole('button', { name: 'Fortsetzen' }).click()

  const student = await browser.newContext()
  const teammate = await browser.newContext()
  try {
    const participant = await student.newPage()
    await participant.goto('/')
    await participant.getByLabel('Workshop-Code').fill(code)
    await participant.getByLabel('Anzeigename').fill('Alex')
    await participant.getByRole('radio', { name: 'Zweierteam' }).check()
    await participant.getByLabel('Teamname').fill('Cipher')
    await participant.getByRole('button', { name: 'Einsatz betreten' }).click()
    await expect(participant.getByRole('heading', { name: 'Missionsübersicht' })).toBeVisible()
    const invite = await participant.locator('.invite code').textContent()
    expect(invite).toBeTruthy()

    const partner = await teammate.newPage()
    await partner.goto('/')
    await partner.getByLabel('Workshop-Code').fill(code)
    await partner.getByLabel('Anzeigename').fill('Jana')
    await partner.getByRole('radio', { name: 'Zweierteam' }).check()
    await partner.getByLabel('Einem bestehenden Team beitreten').check()
    await partner.getByLabel('Team-Code').fill(invite!)
    await partner.getByRole('button', { name: 'Einsatz betreten' }).click()
    await expect(partner.getByText('Alex · Jana', { exact: true })).toBeVisible()

    await participant.getByRole('link', { name: 'Aktuelle Mission First Contact' }).click()
    await participant.getByRole('button', { name: 'Übungsdaten', exact: true }).click()
    const downloadPromise = participant.waitForEvent('download')
    await participant.getByRole('link', { name: 'Statusprojekt herunterladen' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('nexora-status.zip')
    expect(await download.failure()).toBeNull()
    await participant.getByRole('button', { name: 'Aufgabe', exact: true }).click()
    await participant.getByLabel('Name des lokalen Detectors').fill('Falsch')
    await participant.getByLabel('Verification-Status').fill('unverified')
    await participant.getByLabel('Credential-Typ').fill('api')
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await expect(participant.getByText('Prüfe deine Antwort.')).toBeVisible()
    await participant.getByRole('button', { name: 'Hinweise (0/3)' }).click()
    await participant.getByRole('button', { name: /Hinweis 1 anfordern/ }).click()
    await expect(participant.getByRole('heading', { name: /Hinweis 1/ })).toBeVisible()
    await participant.getByRole('button', { name: 'Aufgabe', exact: true }).click()
    await participant.getByLabel('Name des lokalen Detectors').fill('NexoraLab')
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await next(participant)
    await expect(participant.getByRole('heading', { name: 'Hidden Credentials', exact: true })).toBeVisible()
    await participant.reload()
    await expect(participant.getByRole('heading', { name: 'Hidden Credentials', exact: true })).toBeVisible()
    await expect(admin.getByText('1/7 gelöst')).toBeVisible()
    await expect(admin.getByText('1 Fehlversuche')).toBeVisible()
    await admin.getByRole('button', { name: 'Details für Cipher' }).click()
    await expect(admin.getByRole('heading', { name: 'Antworten und Versuche' })).toBeVisible()
    await expect(admin.locator('table').getByText('Korrekt', { exact: true })).toBeVisible()

    await participant.getByLabel('logs/application.log', { exact: true }).check()
    await participant.getByLabel('config/application.yml', { exact: true }).check()
    await participant.getByLabel('Name des lokalen Detectors').fill('Nexora Lab')
    await participant.getByRole('radio', { name: /Umgebung, Berechtigungen/ }).check()
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await next(participant)
    await participant.getByLabel('Betroffene Datei', { exact: true }).fill('config/connector.yml')
    await participant.getByLabel('Commit-ID', { exact: true }).fill('ff1de29')
    await participant.getByRole('radio', { name: /frühere Commit bleibt/ }).check()
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await next(participant)
    const findings = participant.locator('.sortable > li')
    await findings.filter({ hasText: 'B · Deploy' }).dragTo(findings.first())
    await expect(findings.first()).toContainText('B · Deploy')
    await sort(participant, ['B · Deploy', 'A · Registry', 'C · API', 'D · API'])
    await participant.getByRole('radio', { name: /Umgebung, Rechte/ }).check()
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await next(participant)
    await participant.getByLabel('Incident-Log filtern').fill('09:18')
    await expect(participant.locator('.log-view')).toContainText('unexpected lifecycle process')
    await expect(participant.locator('.log-view')).not.toContainText('09:25')
    await sort(participant, ['Abhängigkeit aktualisiert', 'Paketinstallation gestartet', 'Unerwarteter Lifecycle-Prozess beobachtet',
      'Credential-Scan beobachtet', 'Unerwartete Netzwerkverbindung', 'Security-Alert ausgelöst'])
    await participant.getByRole('radio', { name: /Installation der geänderten Abhängigkeit/ }).check()
    await participant.getByRole('checkbox', { name: /Runner isolieren/ }).check()
    await participant.getByRole('checkbox', { name: /Credentials widerrufen/ }).check()
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await next(participant)
    await participant.getByLabel('GitHub-Actions-Workflow (YAML)').fill('name: trufflehog')
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await expect(participant.getByText('Prüfe deine Antwort.')).toBeVisible()
    await participant.getByLabel('GitHub-Actions-Workflow (YAML)').fill(await readFile('exercises/mission-06/reference.yml', 'utf8'))
    await participant.getByRole('button', { name: 'Antwort prüfen' }).click()
    await next(participant)
    await participant.getByLabel('Betroffenes Repository').fill('nexora-release')
    await participant.getByLabel('Commit-ID des historischen Findings').fill('bd0d59f')
    await participant.getByRole('checkbox', { name: 'API-Credential' }).check()
    await participant.getByRole('checkbox', { name: 'Deploy-Credential' }).check()
    await participant.getByRole('checkbox', { name: 'config/runtime.env' }).check()
    await participant.getByRole('checkbox', { name: 'config/legacy-release.env' }).check()
    await participant.getByRole('radio', { name: 'Deploy-Credential' }).check()
    for (const name of [/Betroffene Credentials widerrufen/, /Release-Pfad eingrenzen/, /Audit-Logs und Deployment-Historie/,
      /zentralen Secret Store/, /Least Privilege/, /verbindlichen CI\/CD-Check/]) {
      await participant.getByRole('checkbox', { name }).check()
    }
    await participant.getByRole('button', { name: 'Incident Report einreichen' }).click()
    await expect(participant.getByRole('heading', { name: 'INCIDENT RESOLVED' })).toBeVisible()
    await expect(participant.getByText('990', { exact: true })).toBeVisible()
    await expect(admin.getByText('7/7 gelöst')).toBeVisible()
    const exported = admin.waitForEvent('download')
    await admin.getByRole('button', { name: 'Ergebnisse exportieren' }).click()
    expect((await exported).suggestedFilename()).toMatch(/^nexora-ergebnisse-.*\.csv$/)
    await admin.getByRole('button', { name: 'Beenden', exact: true }).click()
    await expect(admin.getByRole('heading', { name: 'Abschlussübersicht' })).toBeVisible()
  } finally {
    await student.close()
    await teammate.close()
  }
})

test('Mobiles Onboarding ist per Tastatur nutzbar und erfüllt die automatisierten Axe-Prüfungen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Operation Leaked Secrets' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Zum Inhalt' })).toBeFocused()
  const solo = page.getByRole('radio', { name: 'Einzeln' })
  await solo.focus()
  await solo.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Zweierteam' })).toBeChecked()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(axe.violations).toEqual([])
  await page.getByRole('link', { name: 'Installation', exact: true }).click()
  await page.getByRole('combobox', { name: 'Betriebssystem oder Laufzeit' }).selectOption('Windows')
  await page.getByRole('checkbox', { name: /erwartete Finding/ }).check()
  await expect(page.getByText('Funktionstest bestätigt')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('checkbox', { name: /erwartete Finding/ })).toBeChecked()
})

