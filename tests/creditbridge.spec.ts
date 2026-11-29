import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function shot(page: Page, name: string) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.allSettled(document.getAnimations().filter(animation => animation instanceof CSSAnimation &&
      (animation.animationName.startsWith('chapter-') || animation.animationName.startsWith('-ua-view-transition'))).map(animation => animation.finished))
  })
  await page.screenshot({ path: `test-results/${name}.png` })
}
const stage = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const nav = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main workspace navigation' }).getByRole('link', { name, exact: true })
const ledger = (page: Page) => page.getByRole('region', { name: 'Your international ledger' })

async function enter(page: Page) {
  await page.goto('/start')
  await fillProfile(page)
  await expect(page.getByRole('heading', { name: /Welcome,\s*Mira Patel/ })).toBeVisible()
}

async function fillProfile(page: Page, useDefaultEmail = false) {
  await page.getByLabel('Full name', { exact: true }).fill('Mira Patel')
  if (!useDefaultEmail) await page.getByLabel('Email', { exact: true }).fill('mira@example.com')
  await page.getByRole('button', { name: 'Create Profile' }).click()
}


const authorization = (page: Page) => page.getByRole('checkbox', { name: /Authorize financial retrieval/ })
const confirming = (page: Page) => page.getByRole('button', { name: 'Connect financial history', exact: true })
const verifying = (page: Page) => page.getByRole('button', { name: 'Verify and authorize', exact: true })
const retrieving = (page: Page) => page.getByRole('button', { name: 'Retrieve financial records', exact: true })
const generating = (page: Page) => page.getByRole('button', { name: 'Generate Credit Passport', exact: true })
const viewPassport = (page: Page) => page.getByRole('link', { name: 'View Credit Passport', exact: true })

async function openConnection(page: Page) {
  await nav(page, 'Credit').click()
  await confirming(page).click()
}

async function verify(page: Page) {
  await authorization(page).check()
  await verifying(page).click()
  await expect(stage(page, 'Financial record retrieval')).toBeVisible()
}

async function connect(page: Page) {
  await openConnection(page)
  await verify(page)
  await expect(ledger(page).locator('.account-trigger')).toHaveCount(5, { timeout: 10_000 })
}

async function complete(page: Page) {
  await enter(page)
  await connect(page)
  await page.getByRole('button', { name: 'Generate estimated credit score' }).click()
  await generating(page).click()
  await expect(page).toHaveURL(/\/app\/passport\?open=1/)
  await expect(stage(page, 'Credit Passport booklet').getByRole('status')).toContainText('01–02')
}

async function share(page: Page, recipient: RegExp, days: string, scope: 'summary' | 'full') {
  await page.getByRole('button', { name: 'Share Passport' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('radio', { name: recipient }).check()
  if (recipient.source.includes('Enter')) {
    await dialog.getByLabel('Recipient name').fill('Example recipient')
    await dialog.getByLabel('Recipient email').fill('recipient@example.com')
  }
  await dialog.getByLabel('Sharing permission').selectOption(scope)
  await dialog.getByLabel('Access duration').selectOption(days)
  await dialog.getByRole('button', { name: 'Review access' }).click()
  await expect(dialog.getByText(`${days} days`, { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: 'Create access' }).click()
  await expect(dialog).toBeHidden()
}


test.describe('Motion playback', () => {
  test('plays the landing, retrieval, estimate and press, then turns bound pages and exports the report', async ({ page }) => {
    test.setTimeout(65_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Your credit history\..*Now without borders\./)
    await expect(page.getByRole('link', { name: 'Get Started' })).not.toBeInViewport()
    await expect(page.getByRole('link', { name: 'Get Started' })).toHaveCount(1)
    const canvas = page.locator('.story-canvas')
    const raster = () => canvas.evaluate(el => (el as HTMLCanvasElement).toDataURL())
    await expect(page.locator('.story-track')).toHaveAttribute('data-beat', '0')
    await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>('canvas')!.width > 600)
    await shot(page, 'redesign-hero-desktop')
    const initial = await raster()
    await page.evaluate(() => scrollTo(0, innerHeight * .61))
    await expect(page.locator('.story-track')).toHaveAttribute('data-beat', '1')
    await expect.poll(async () => (await raster()) !== initial).toBe(true)
    await page.evaluate(() => scrollTo(0, 0))
    await expect(page.locator('.story-track')).toHaveAttribute('data-beat', '0')
    await expect.poll(async () => (await raster()) === initial).toBe(true)
    const frameTimes = await page.evaluate(async () => {
      let previous = performance.now()
      const intervals: number[] = []
      for (let i = 1; i <= 45; i++) {
        window.scrollTo(0, window.innerHeight * i / 26)
        await new Promise<void>(resolve => requestAnimationFrame(now => {
          intervals.push(now - previous)
          previous = now
          resolve()
        }))
      }
      return intervals
    })
    expect(frameTimes.length).toBe(45)
    await test.info().attach('landing-frame-intervals', { body: JSON.stringify(frameTimes), contentType: 'application/json' })
    for (const [chapter, phase] of [['experience', '0'], ['crossing', '2'], ['begin', '4']]) {
      await page.locator('#' + chapter).evaluate(el => el.scrollIntoView())
      await expect(page.locator('.story-track')).toHaveAttribute('data-beat', phase)
      await shot(page, 'film-' + chapter)
    }
    await page.getByRole('link', { name: 'Get Started' }).click()
    await expect(page.getByLabel('Email', { exact: true })).toHaveValue('example@gmail.com')
    await expect(page.getByLabel('Destination')).toHaveValue('Canada')
    await expect(page.getByLabel('Arrival year')).toHaveValue('2025')
    await expect(page.getByLabel('Full name')).toHaveValue('')
    await page.waitForTimeout(220)
    await shot(page, 'redesign-profile-entry')
    await fillProfile(page)
    await expect(stage(page, 'Identity assembly')).toBeVisible()
    await expect(page.getByRole('heading', { name: /Welcome,\s*Mira Patel/ })).toBeVisible()
    expect(await page.getByRole('navigation').getByRole('link').allTextContents()).toEqual(['Home', 'Credit', 'Passport', 'Profile'])
    await expect(page.getByText('HDFC Bank')).toHaveCount(0)
    await page.waitForTimeout(210)
    await shot(page, 'redesign-home')
    await nav(page, 'Credit').click()
    const connectButton = confirming(page)
    const restWidth = await connectButton.evaluate(element => element.offsetWidth)
    await connectButton.hover()
    await expect.poll(() => connectButton.evaluate(element => element.offsetWidth)).toBe(restWidth)
    const track = page.getByRole('list', { name: 'Financial connection progress' })
    await expect(track.locator('[aria-current=step]')).toHaveText('1Connect')
    await connectButton.click()
    await expect(track.locator('[aria-current=step]')).toHaveText('2Authorize')
    await expect(page.getByRole('radio', { name: /PAN/ })).toBeChecked()
    await expect(page.locator('input[type=text]')).toHaveCount(0)
    await verifying(page).click()
    await expect(stage(page, 'Financial identity verification')).toHaveCount(0)
    await shot(page, 'redesign-authorization')
    await page.getByText('Test scenarios', { exact: true }).click()
    await page.getByLabel('Financial authorization scenario').selectOption('mismatch')
    await authorization(page).check()
    await verifying(page).click()
    const checking = stage(page, 'Financial identity verification')
    await expect(checking.locator('.failure-art')).toBeVisible()
    await expect(checking.getByRole('button', { name: 'Try again' })).not.toBeVisible()
    await expect(checking.getByRole('alert')).toContainText('Holder details differ')
    await expect(checking.locator('.failure-art')).toBeVisible()
    await checking.getByRole('button', { name: 'Try again' }).click()
    await expect(authorization(page)).toHaveCount(0)
    await expect(checking.locator('.connection-instrument')).toHaveAttribute('data-phase', '1')
    await expect(checking.locator('.rig-signal').first()).toHaveCSS('opacity', '1')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('creditbridge-journey-v2')!).workspace.financialAuthorization)).toBeUndefined()
    const carrier = await checking.locator('.connection-instrument').elementHandle()
    const searching = stage(page, 'Financial record retrieval')
    await expect(searching.locator('.connection-instrument')).toHaveAttribute('data-phase', '2')
    await expect(searching.getByRole('status')).toContainText('Authorization granted')
    expect(await carrier!.evaluate(node => node === document.querySelector('.sequence-stage .connection-instrument'))).toBe(true)
    await expect(retrieving(page)).toHaveCount(0)
    await expect(searching.getByText('HDFC Bank')).toHaveCount(0)
    await expect(searching.getByText('HDFC Bank')).toBeVisible()
    await shot(page, 'redesign-retrieval')
    await expect(ledger(page).locator('.account-trigger')).toHaveCount(5)
    await expect(page.getByText('10,970', { exact: false }).first()).toBeAttached()
    await ledger(page).getByLabel('Filter accounts').selectOption('Credit card')
    await expect(ledger(page).locator('.account-trigger')).toHaveCount(2)
    await ledger(page).getByRole('button', { name: /HDFC Bank.*Regalia/ }).click()
    await expect(ledger(page).getByRole('meter')).toHaveCount(0)
    await expect(ledger(page).getByText('Settled in full')).toHaveCount(2)
    await expect(ledger(page).getByText('Historical credit limit')).toBeVisible()
    const expandedAccount = ledger(page).locator('.account-disclosure[data-expanded=true]')
    await expandedAccount.getByRole('button', { name: 'Period 1, On time' }).click()
    await expect(expandedAccount.getByRole('status')).toContainText('On time')
    await expect(ledger(page).getByRole('region', { name: 'Source illustration' })).toContainText('768')
    await shot(page, 'redesign-ledger')
    await page.getByRole('button', { name: 'Generate estimated credit score' }).click()
    const score = stage(page, 'Estimated score calculation')
    await expect(score.locator('.evaluation-art')).toHaveAttribute('data-factor-step', '2')
    await expect.poll(async () => {
      const value = Number(await score.locator('.assessment-count').textContent())
      return value > 525 && value < 695
    }).toBe(true)
    await shot(page, 'redesign-estimate-motion')
    await expect(page.getByRole('heading', { name: 'Developing indicative history' })).toBeVisible()
    await expect(page.locator('.result-score [aria-hidden]')).toHaveText('695')
    await page.getByText('How this score was calculated').click()
    await expect(page.getByText('+50.4', { exact: true })).toBeVisible()
    await shot(page, 'redesign-estimate-result')
    await generating(page).click()
    const press = stage(page, 'Credit Passport generation')
    await expect(press.locator('.press-seal')).toBeVisible()
    await shot(page, 'redesign-press')
    await expect(page).toHaveURL(/passport\?open=1/)
    const book = stage(page, 'Credit Passport booklet')
    await expect(book.getByRole('status')).toContainText('01–02')
    await page.waitForTimeout(220)
    await shot(page, 'redesign-passport-open')
    await book.getByRole('button', { name: 'Close Passport' }).click()
    await expect(book.locator('.passport-physical-frame')).toHaveAttribute('data-hard', 'true')
    await expect(book.locator('.sealed-passport')).toHaveCSS('opacity', '1')
    await expect(book.locator('.hardcover-back')).toHaveCSS('backface-visibility', 'hidden')
    await expect(book.getByRole('button', { name: 'Open Passport booklet' })).toBeEnabled()
      await shot(page, '15-passport-cover')
      const cover = book.getByRole('button', { name: 'Open Passport booklet' })
      await cover.hover({ position: { x: 20, y: 35 } })
      await expect.poll(() => book.locator('.tilt-surface').evaluate(el => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m13))).toBeGreaterThan(.025)
      await cover.focus()
      await page.keyboard.press('Enter')
      const physicalFrame = book.locator('.passport-physical-frame')
      const frameNode = (await physicalFrame.elementHandle())!
      const spineNode = (await physicalFrame.locator('.book-gutter').elementHandle())!
      await expect(physicalFrame).toHaveAttribute('data-hard', 'true')
      await expect.poll(() => physicalFrame.evaluate(el => parseFloat((el as HTMLElement).style.getPropertyValue('--cover-angle')))).toBeLessThan(-10)
      await expect(book.locator('.paper-fold-canvas')).toBeHidden()
      await expect(book.getByRole('status')).toContainText('01–02 / 04')
      await expect(physicalFrame).toBeInViewport({ ratio: 1 })
      await expect(book.getByRole('article', { name: 'Page 2: Canadian Credit Equivalent' })).toContainText('695 / 850')
      await expect(book.getByRole('article', { name: 'Page 1: Identity' })).toContainText('VerificationComplete')
      await expect(book.getByText(/Read spread at full size/i)).toHaveCount(0)
      await book.scrollIntoViewIfNeeded()
      await shot(page, '16-passport-holder')
      const nextCorner = book.getByRole('button', { name: 'Turn the right page forward' })
      await nextCorner.hover()
      const box = (await nextCorner.boundingBox())!
      const leafWidth = await book.locator('.passport-physical-frame').evaluate(el => el.clientWidth / 2)
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x - 25, y - 4, { steps: 3 })
      await expect(book.locator('.paper-fold-canvas')).toBeVisible()
      await page.mouse.up()
      await expect(book.locator('.paper-fold-canvas')).toBeHidden()
      await expect(book.getByRole('status')).toContainText('01–02')
      await nextCorner.hover()
      const next = (await nextCorner.boundingBox())!
      const nextX = next.x + next.width / 2
      const nextY = next.y + next.height / 2
      await page.mouse.move(nextX, nextY)
      await page.mouse.down()
      await page.mouse.move(nextX - leafWidth * .52, nextY - 33, { steps: 8 })
      const paper = book.locator('.paper-fold-canvas')
      await expect.poll(async () => Number(await paper.getAttribute('data-curvature'))).toBeGreaterThan(.9)
      await expect.poll(async () => Number(await paper.getAttribute('data-front-facets'))).toBeGreaterThan(0)
      await expect.poll(async () => Number(await paper.getAttribute('data-back-facets'))).toBeGreaterThan(0)
      await expect.poll(async () => Number(await book.locator('.fold-shadow').evaluate(el => getComputedStyle(el).opacity))).toBeGreaterThan(.3)
      await shot(page, '16b-passport-curl')
      await page.mouse.up()
      await expect(book.getByRole('status')).toContainText('03–04 / 04')
      const rear = book.getByRole('button', { name: 'Turn the left page back' })
      await rear.hover()
      const prev = (await rear.boundingBox())!
      const prevX = prev.x + prev.width / 2, prevY = prev.y + prev.height / 2
      await page.mouse.move(prevX, prevY)
      await page.mouse.down()
      await page.mouse.move(prevX + leafWidth * .31, prevY - 33, { steps: 5 })
      await expect(physicalFrame).toHaveAttribute('data-turn', '-1')
      await expect(physicalFrame).toHaveAttribute('data-hard', 'false')
      await expect.poll(async () => Number(await paper.getAttribute('data-sheet-position'))).toBeGreaterThan(.65)
      await page.mouse.move(prevX + leafWidth * .56, prevY - 33, { steps: 5 })
      await expect.poll(async () => Number(await paper.getAttribute('data-sheet-position'))).toBeLessThan(.49)
      await expect.poll(async () => Number(await paper.getAttribute('data-front-facets'))).toBeGreaterThan(0)
      await expect.poll(async () => Number(await paper.getAttribute('data-back-facets'))).toBeGreaterThan(0)
      await expect.poll(async () => Number(await book.locator('.fold-shadow').evaluate(el => getComputedStyle(el).opacity))).toBeGreaterThan(.3)
      await shot(page, '16c-passport-reverse-curl')
      await page.mouse.up()
      await expect(book.getByRole('status')).toContainText('01–02 / 04')
      await expect(book).toHaveCSS('outline-style', 'none')
      await book.getByRole('button', { name: 'Close Passport' }).click()
      await expect(physicalFrame).toHaveAttribute('data-hard', 'true')
      await expect(cover).toBeVisible()
      await expect(cover).toBeEnabled()
      await cover.click()
      await expect(book.getByRole('status')).toContainText('01–02')
      const size = await physicalFrame.evaluate(el => [el.clientWidth, el.clientHeight])
      await book.focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowLeft')
      await expect(physicalFrame).toHaveAttribute('data-hard', 'false')
      await expect(book.getByRole('status')).toContainText('03–04 / 04')
      await expect(book.getByRole('article', { name: /^Page 3: Financial summary/ })).toContainText('$10,970')
      await expect(book.getByRole('article', { name: 'Page 4: Closing page' })).toContainText('India → Canada')
      await shot(page, 'refined-passport-closing-spread')
      await page.keyboard.press('ArrowLeft')
      await expect(book.getByRole('status')).toContainText('01–02 / 04')
      await expect.poll(() => physicalFrame.evaluate(el => [el.clientWidth, el.clientHeight])).toEqual(size)
      expect(await frameNode.evaluate(el => el === document.querySelector('.passport-physical-frame'))).toBeTruthy()
      expect(await spineNode.evaluate(el => el === document.querySelector('.book-gutter'))).toBeTruthy()
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Download PDF' }).click()
      const pdf = await download
      expect(pdf.suggestedFilename()).toMatch(/^creditbridge-cb-.*\.pdf$/)
      await pdf.saveAs('test-results/creditbridge-financial-report.pdf')
      const reportPDF = (await readFile(await pdf.path())).toString('latin1')
      for (const value of ['HDFC Bank', 'ICICI Coral Credit Card', 'State Bank of India', 'Profile email', '695 / 850', 'Settled in full', 'Settled credit accounts', 'Repayment: 1 of 1 on time', '50.4', 'Retrieved account records', '/Count 2']) expect(reportPDF).toContain(value)
      expect(reportPDF).not.toMatch(/SAMPLE-|Outstanding balances|\$2,110|Utilization: 16%/)

    expect(errors).toEqual([])
  })
})

test.describe('State, recovery and responsive behavior', () => {
  test.use({ reducedMotion: 'reduce' })

  test('tests verification failures, interruption, and Canada coverage', async ({ page }) => {
    await enter(page)
    await nav(page, 'Credit').click()
    await page.getByRole('radio', { name: /Canada/ }).check()
    await expect(confirming(page)).toBeDisabled()
    await expect(page.getByText(/Canadian record retrieval is unavailable/)).toBeVisible()
    await page.getByRole('radio', { name: /India/ }).check()
    await confirming(page).click()
    for (const [scenario, title] of [['mismatch', 'Holder details differ'], ['duplicate', 'Duplicate document detected'], ['expired', 'Document has expired'], ['invalid', 'Document could not be read'], ['flagged', 'Document flagged for review']]) {
      await page.getByText('Test scenarios', { exact: true }).click()
      await page.getByLabel('Financial authorization scenario').selectOption(scenario)
      await authorization(page).check()
      await verifying(page).click()
      await expect(page.getByRole('alert')).toContainText(title)
      await expect(ledger(page)).toHaveCount(0)
      const failed = stage(page, 'Financial identity verification')
      await expect(failed.locator('.failure-art')).toBeVisible()
      await expect(failed.getByRole('button', { name: 'Try again' })).toBeVisible()
      await failed.getByRole('button', { name: 'Change verification details' }).click()
      await expect(authorization(page)).toBeChecked()
    }
    await page.getByText('Test scenarios', { exact: true }).click()
    await page.getByLabel('Financial authorization scenario').selectOption('interrupted')
    await verify(page)
    await expect(page.getByRole('alert')).toContainText('Institution connection interrupted')
    await expect(page.getByText('HDFC Bank')).toHaveCount(0)
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(ledger(page).locator('.account-trigger')).toHaveCount(5)
  })

  test('keeps authorization across reloads and cancels incomplete work on navigation', async ({ page }) => {
    await enter(page)
    await page.goto('/app/issue')
    await expect(confirming(page)).toBeVisible()
    await expect(generating(page)).toHaveCount(0)
    await confirming(page).click()
    await verify(page)
    await page.reload()
    await expect(stage(page, 'Financial record retrieval')).toBeVisible()
    await page.reload()
    await expect(ledger(page)).toHaveCount(0)
    await expect(ledger(page).locator('.account-trigger')).toHaveCount(5)
    await page.reload()
    await expect(ledger(page).locator('.account-trigger')).toHaveCount(5)
    await page.getByRole('button', { name: 'Generate estimated credit score' }).click()
    await expect(generating(page)).toBeVisible()
    await page.reload()
    await expect(generating(page)).toBeVisible()
    await generating(page).click()
    await expect(page).toHaveURL(/passport\?open=1/)
    await page.reload()
    await expect(stage(page, 'Credit Passport booklet').getByRole('status')).toContainText('01–02')
  })

  test('reauthorizing a different method invalidates the assessment and archives the immutable Passport', async ({ page }) => {
    await complete(page)
    await page.getByRole('checkbox', { name: /Allow local sharing/ }).check()
    await page.evaluate(() => {
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key === 'creditbridge-journey-v2') throw new DOMException('Storage rejected', 'QuotaExceededError')
        save.call(this, key, value)
      }
      window.addEventListener('creditbridge-test-restore-storage', () => { Storage.prototype.setItem = save }, { once: true })
    })
    await page.getByRole('button', { name: 'Share Passport' }).click()
    const draft = page.getByRole('dialog', { name: 'Share Passport' })
    await draft.getByRole('button', { name: 'Review access' }).click()
    await draft.getByRole('button', { name: 'Create access' }).click()
    await expect(draft.getByRole('alert')).toContainText('This browser could not save the permission')
    await expect(page.locator('.permission-rows li')).toHaveCount(0)
    await page.evaluate(() => window.dispatchEvent(new Event('creditbridge-test-restore-storage')))
    await page.keyboard.press('Escape')
    await share(page, /Housing partner/i, '7', 'summary')
    const prior = await page.locator('.publication-id').innerText()
    await nav(page, 'Credit').click()
    await page.getByRole('button', { name: 'Review connection' }).click()
    await confirming(page).click()
    await page.getByRole('radio', { name: /Aadhaar/ }).check()
    await verify(page)
    await expect(ledger(page)).toHaveCount(0)
    await expect(generating(page)).toHaveCount(0)
    await expect(ledger(page).locator('.account-trigger')).toHaveCount(5)
    await page.getByRole('button', { name: 'Generate estimated credit score' }).click()
    await generating(page).click()
    await expect(page).toHaveURL(/passport\?open=1/)
    await expect(page.locator('.publication-id')).not.toHaveText(prior)
    await expect(page.locator('.permission-rows li')).toContainText('Revoked')
    await page.getByText('Previous issues', { exact: false }).first().click()
    await page.getByRole('button', { name: /View CB-/ }).click()
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Mira Patel' })).toBeAttached()
    await page.keyboard.press('Escape')
  })

  test('scopes local sharing, handles expiry and revocation, and preserves privacy on reload', async ({ page }) => {
    await page.clock.install()
    await complete(page)
    await expect(page.getByRole('button', { name: 'Share Passport' })).toBeDisabled()
    await page.getByRole('checkbox', { name: /Allow local sharing/ }).check()
    await page.evaluate(() => {
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key === 'creditbridge-journey-v2') throw new DOMException('Storage rejected', 'QuotaExceededError')
        save.call(this, key, value)
      }
      window.addEventListener('creditbridge-test-restore-storage', () => { Storage.prototype.setItem = save }, { once: true })
    })
    await page.getByRole('button', { name: 'Share Passport' }).click()
    const draft = page.getByRole('dialog', { name: 'Share Passport' })
    await draft.getByRole('button', { name: 'Review access' }).click()
    await draft.getByRole('button', { name: 'Create access' }).click()
    await expect(draft.getByRole('alert')).toContainText('This browser could not save the permission')
    await expect(page.locator('.permission-rows li')).toHaveCount(0)
    await page.evaluate(() => window.dispatchEvent(new Event('creditbridge-test-restore-storage')))
    await page.keyboard.press('Escape')
    await share(page, /Housing partner/i, '7', 'summary')
    await share(page, /Enter a recipient/i, '30', 'full')
    const housing = page.locator('.permission-rows li').filter({ hasText: 'Housing partner' })
    const custom = page.locator('.permission-rows li').filter({ hasText: 'Example recipient' })
    await expect(housing).toContainText('Active')
    await expect(custom).toContainText('Full Passport')
    const authorized = page.getByRole('dialog', { name: 'Authorized report' })
    await custom.getByRole('button', { name: 'View report' }).click()
    await expect(authorized.getByRole('heading', { name: 'Retrieved accounts' })).toBeVisible()
    await authorized.getByText('HDFC Bank · HDFC Regalia Credit Card', { exact: true }).click()
    await expect(authorized.getByText('Credit card · Settled in full · 30 months', { exact: true })).toBeVisible()
    await expect(authorized.getByText(/Outstanding balances/)).toHaveCount(0)
    await expect(authorized.getByRole('button', { name: 'Close dialog' })).toBeInViewport()
    await expect(authorized.getByRole('button', { name: 'Download authorized PDF' })).toBeVisible()
    const authorizedDownload = page.waitForEvent('download')
    await authorized.getByRole('button', { name: 'Download authorized PDF' }).click()
    expect((await readFile(await (await authorizedDownload).path())).toString('latin1')).toContain('ICICI Coral Credit Card')
    await shot(page, '17b-authorized-report')
    await page.keyboard.press('Escape')
    await housing.getByRole('button', { name: 'View report' }).click()
    await expect(authorized).toContainText('695 / 850')
    await expect(authorized.getByRole('heading', { name: 'Retrieved accounts' })).toHaveCount(0)
    await expect(authorized.getByRole('button', { name: 'Download authorized PDF' })).toHaveCount(0)
    await page.clock.fastForward(8 * 86400000)
    await expect(authorized).toContainText('This local permission is no longer active.')
    await page.keyboard.press('Escape')
    await expect(housing).toContainText('Expired')
    await expect(housing.getByRole('button', { name: 'View report' })).toHaveCount(0)
    await custom.getByRole('button', { name: 'Revoke', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Revoke access' }).click()
    await expect(custom).toContainText('Revoked')
    await share(page, /Newcomer centre/i, '30', 'full')
    await page.getByRole('checkbox', { name: /Allow local sharing/ }).uncheck()
    await page.reload()
    await expect(page.locator('.permission-rows li').filter({ hasText: 'Newcomer centre' })).toContainText('Revoked')
    await expect(housing).toContainText('Expired')
  })

  test('edits profile with dependency invalidation, exports, signs out, resumes and resets', async ({ page }) => {
    await complete(page)
    await nav(page, 'Profile').click()
    const exporting = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export data' }).click()
    const bytes = await readFile(await (await exporting).path(), 'utf8')
    const saved = JSON.parse(bytes)
    expect(saved.profile.name).toBe('Mira Patel')
    expect(saved.verification.document).toBe('PAN')
    expect(saved.financialAuthorization.method).toBe('PAN')
    expect(bytes).not.toContain('SAMPLE-')
    await page.getByRole('button', { name: 'Edit profile' }).click()
    await page.getByRole('dialog').getByLabel('Full name', { exact: true }).fill('Mira Example')
    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.getByText('Financial connection pending')).toBeVisible()
    await nav(page, 'Passport').click()
    await expect(page.getByText('Previous issue', { exact: true })).toBeVisible()
    await nav(page, 'Profile').click()
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/\/$/)
    await page.goto('/app')
    await expect(page.getByRole('button', { name: 'Continue to Home' })).toBeVisible()
    await page.getByRole('button', { name: 'Continue to Home' }).click()
    await expect(page.getByRole('link', { name: 'Connect financial history' })).toBeVisible()
    await nav(page, 'Profile').click()
    await page.getByRole('button', { name: 'Reset data' }).click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Reset data' })).toBeFocused()
    await page.getByRole('button', { name: 'Reset data' }).click()
    await page.getByRole('button', { name: 'Confirm reset' }).click()
    await page.getByRole('link', { name: 'Get Started' }).click()
    await expect(page.getByRole('button', { name: 'Create Profile' })).toBeVisible()
  })


  test('fits complete name words in onboarding and the Home title', async ({ page }) => {
    for (const [name, width] of [['Mira Patel', 1440], ['Venkateshwaran', 320], ['Krishna Reddy Bovilla', 390]] as const) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/start')
      await page.evaluate(() => localStorage.removeItem('creditbridge-journey-v2'))
      await page.reload()
      await page.getByLabel('Full name', { exact: true }).fill(name)
      const plate = page.locator('.identity-plate .fit-name')
      await expect(plate).toHaveText(name)
      await page.getByRole('button', { name: 'Create Profile' }).click()
      const heading = page.locator('.home-register-title h1 .fit-name')
      await expect(heading).toHaveText(name)
      await expect.poll(() => heading.evaluate(element => {
        const bounds = element.getBoundingClientRect()
        return [...element.querySelectorAll(':scope > span > span')].every(word => {
          const wordBounds = word.getBoundingClientRect()
          return word.getClientRects().length === 1 && wordBounds.left >= bounds.left - 1 && wordBounds.right <= bounds.right + 1
        })
      })).toBe(true)
    }
  })

  test('checks six viewport sizes, reduced motion, keyboard and an emulated touch turn', async ({ page }) => {
    test.setTimeout(55_000)
    for (const [width, height] of [[1920,1080],[1440,900],[1280,720],[768,1024],[390,844],[320,568]]) {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      await expect(page.getByRole('link', { name: 'Get Started' })).not.toBeInViewport()
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(height * 2)
      for (const chapter of ['experience','crossing','begin']) {
        await page.locator('#' + chapter).evaluate(el => el.scrollIntoView())
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
      await page.locator('#experience').evaluate(el => el.scrollIntoView())
      await shot(page, 'redesign-hero-' + width)
    }
    await complete(page)
    for (const [width, height] of [[320,568],[390,844],[768,1024],[1280,720],[1440,900],[1920,1080]]) {
      await page.setViewportSize({ width, height })
      for (const destination of ['Home','Credit','Passport','Profile']) {
        await nav(page, destination).click()
        await page.evaluate(() => document.fonts.ready)
        expect(await page.evaluate(() => document.documentElement.scrollWidth), destination + ' ' + width).toBe(width)
        if (width === 320 || width === 768) await shot(page, 'redesign-' + destination + '-' + width)
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/app/passport?open=1')
    const book = stage(page, 'Credit Passport booklet')
    await expect(book.getByRole('status')).toContainText('01–02')
    const touch = await page.context().newCDPSession(page)
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true })
    const scene = book.locator('.passport-physical-stage')
    await scene.scrollIntoViewIfNeeded()
    const bounds = (await scene.boundingBox())!
    const x = Math.round(bounds.x + bounds.width * .78), y = Math.round(bounds.y + bounds.height * .61)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 30, y }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 104, y: y - 13 }] })
    await expect(book.locator('.paper-fold-canvas')).toBeVisible()
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(book.getByRole('status')).toContainText('03–04 / 04')
    const folio = book.getByRole('region', { name: 'Read Passport pages' })
    await expect(folio.getByRole('article', { name: /Page 3/ })).toContainText('Settled credit accounts')
    await folio.getByRole('button', { name: /Document notes/ }).click()
    await expect(folio.getByRole('article', { name: /Page 4/ })).toContainText('Your financial story travels with you.')
  })

  test('composes the landing and setup for six phone widths', async ({ browser }) => {
    test.setTimeout(55_000)
    for (const [width, height] of [[320,568],[360,780],[375,667],[390,844],[412,915],[430,932]]) {
      const phone = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' })
      try {
        const page = await phone.newPage()
        await page.goto('/')
        const launch = page.getByRole('link', { name: 'Get Started' })
        await expect(launch).not.toBeInViewport()
        const composition = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          art: document.querySelector('.story-field')!.getBoundingClientRect().bottom,
          headline: document.querySelector('.story-opening h1')!.getBoundingClientRect().top,
        }))
        expect(composition.width).toBe(width)
        expect(composition.headline - composition.art).toBeGreaterThanOrEqual(14)
        expect(composition.headline - composition.art).toBeLessThan(85)
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        await launch.tap()
        const name = page.getByLabel('Full name', { exact: true })
        await name.fill('Venkateshwaran')
        const card = page.locator('.entry-art .identity-plate')
        await expect(card).toContainText('Venkateshwaran')
        const cardBox = (await card.boundingBox())!
        const inputBox = (await name.boundingBox())!
        expect(cardBox.y + cardBox.height).toBeLessThan(inputBox.y)
        expect(inputBox.height).toBeGreaterThanOrEqual(44)
        await name.focus()
        await page.evaluate(() => {
          const viewport = window.visualViewport!
          Object.defineProperty(viewport, 'height', { configurable: true, value: 285 })
          viewport.dispatchEvent(new Event('resize'))
        })
        await expect.poll(() => page.evaluate(() => {
          const cardBounds = document.querySelector('.identity-plate')!.getBoundingClientRect()
          const field = document.activeElement!.getBoundingClientRect()
          return cardBounds.top >= 0 && field.bottom <= 285
        })).toBe(true)
        await page.evaluate(() => {
          const viewport = window.visualViewport!
          Reflect.deleteProperty(viewport, 'height')
          viewport.dispatchEvent(new Event('resize'))
        })
        await page.getByRole('button', { name: 'Create Profile' }).tap()
        await expect(nav(page, 'Home')).toHaveAttribute('aria-current', 'page')
        await nav(page, 'Credit').tap()
        await expect(page.getByRole('radio', { name: /India/ })).toBeChecked()
        const dock = await nav(page, 'Credit').evaluate(element => ({
          position: getComputedStyle(element.parentElement!).position,
          bottom: element.parentElement!.getBoundingClientRect().bottom,
        }))
        expect(dock).toEqual({ position: 'fixed', bottom: height })
        await confirming(page).tap()
        await expect(page.getByRole('heading', { level: 1, name: 'Verify and authorize' })).toBeVisible()
        await expect(authorization(page)).not.toBeChecked()
        await verifying(page).tap()
        await expect(stage(page, 'Financial identity verification')).toHaveCount(0)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      } finally { await phone.close() }
    }
  })

  test('plays and reverses the phone film, then completes the faster connection', async ({ browser }) => {
    test.setTimeout(42_000)
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'no-preference' })
    try {
      const page = await phone.newPage()
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      const track = page.locator('.story-track')
      const canvas = page.locator('canvas.story-canvas')
      const image = () => canvas.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL())
      await expect(track).toHaveAttribute('data-beat', '0')
      const opening = await image()
      await page.getByRole('link', { name: /Discover what.s possible/ }).tap()
      await expect.poll(() => track.getAttribute('data-beat')).not.toBe('0')
      await expect(track).toHaveAttribute('data-mobile-chapter', 'crossing')
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await expect(track).toHaveAttribute('data-beat', '4')
      await expect(canvas).toHaveAttribute('data-progress', '1')
      await page.evaluate(() => window.scrollTo(0, 0))
      await expect(track).toHaveAttribute('data-beat', '0')
      await expect.poll(image).toBe(opening)
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await page.getByRole('link', { name: 'Get Started' }).tap()
      await fillProfile(page)
      await openConnection(page)
      await authorization(page).check()
      const start = Date.now()
      await verifying(page).tap()
      const instrument = await stage(page, 'Financial identity verification').locator('.connection-instrument').elementHandle()
      await expect(stage(page, 'Financial record retrieval')).toBeVisible()
      expect(await instrument!.evaluate(node => node === document.querySelector('.sequence-stage .connection-instrument'))).toBe(true)
      await expect(ledger(page).locator('.account-trigger')).toHaveCount(5, { timeout: 8500 })
      const duration = Date.now() - start
      expect(duration).toBeGreaterThan(2950)
      expect(duration).toBeLessThan(5200)
      await expect(ledger(page).getByRole('complementary')).toBeHidden()
      await ledger(page).getByRole('button', { name: /Record sources/ }).tap()
      await expect(ledger(page).getByRole('complementary')).toBeVisible()
    } finally { await phone.close() }
  })

  test('finishes the mobile landing before the action and keeps all artwork clear of copy', async ({ browser }) => {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' })
    try {
      const page = await phone.newPage()
      await page.goto('/')
      const finalCover = page.locator('canvas.story-canvas')
      await expect(page.locator('canvas')).toHaveCount(1)
      const originalCanvas = await finalCover.elementHandle()
      for (const [width, height] of [[320,568],[360,780],[375,667],[390,780],[390,844],[412,915],[430,932]]) {
        await page.setViewportSize({ width, height })
        const checkpoints = await page.evaluate(async () => {
          const cases = []
          const max = document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight
          const field = document.querySelector('.story-field')!
          const canvas = document.querySelector<HTMLCanvasElement>('.story-canvas')!
          const cta = document.querySelector('.story-enter')!
          for (const position of [0, .22, .43, .64, .84, .89, 1]) {
            window.scrollTo(0, max * position)
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            const copy = document.querySelector('.story-beat:has(.story-copy)')!.parentElement!
            cases.push({ clear: field.getBoundingClientRect().bottom <= copy.getBoundingClientRect().top + 1,
              ink: Number(canvas.dataset.progress), action: cta.checkVisibility({ visibilityProperty: true }) })
          }
          return cases
        })
        expect(checkpoints.every(item => item.clear && (!item.action || item.ink === 1))).toBe(true)
        expect(checkpoints.some(item => item.ink > .34 && item.ink < .9)).toBe(true)
        expect(checkpoints.some(item => item.ink === 1 && !item.action)).toBe(true)
        await page.evaluate(() => window.scrollTo(0, document.scrollingElement!.scrollHeight))
        await expect(finalCover).toHaveAttribute('data-progress', '1')
        await expect(page.getByRole('link', { name: 'Get Started' })).toBeInViewport()
        expect(await page.evaluate(() => {
          const art = document.querySelector('.story-field')!.getBoundingClientRect()
          return art.top >= -1 && art.bottom <= innerHeight && document.documentElement.scrollWidth === innerWidth
        })).toBe(true)
        expect(await originalCanvas!.evaluate(canvas => canvas === document.querySelector('.story-canvas'))).toBe(true)
      }
      // Browser chrome can resize the visual viewport without changing the layout viewport.
      await page.evaluate(() => {
        const visual = window.visualViewport!
        Object.defineProperty(visual, 'height', { configurable: true, value: innerHeight - 87 })
        visual.dispatchEvent(new Event('resize'))
      })
      await expect(finalCover).toHaveAttribute('data-progress', '1')
    } finally { await phone.close() }
  })

  test('plays the full closing film on one click and returns to the issued Passport', async ({ page, browser }) => {
    test.setTimeout(65_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await complete(page)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const opening = page.getByRole('button', { name: 'Presentation credits' })
    const saved = () => page.evaluate(() => localStorage.getItem('creditbridge-journey-v2'))
    const previous = await saved()
    await opening.click()
    const theatre = page.getByRole('dialog', { name: 'CreditBridge presentation credits' })
    const film = theatre.locator('.credits-film')
    await expect(film).toHaveAttribute('data-phase', 'reveal')
    await expect(theatre).toHaveAttribute('data-complete', 'false')
    await expect(theatre.getByRole('button', { name: /Next|Replay|Continue/i })).toHaveCount(0)
    const scroll = await page.evaluate(() => scrollY)
    await page.mouse.wheel(300, 950)
    await expect(film).toHaveAttribute('data-phase', 'team', { timeout: 10_000 })
    expect(await page.evaluate(() => scrollY)).toBe(scroll)
    for (const name of ['Mounika', 'Kamsi', 'Pranave', 'Krishna']) {
      await expect(theatre.getByText(name, { exact: true })).toBeInViewport()
    }
    await page.waitForTimeout(1_100)
    await expect(film).toHaveAttribute('data-phase', 'team')
    await expect(film).toHaveAttribute('data-phase', 'transition', { timeout: 6_000 })
    await expect(theatre).toHaveAttribute('data-complete', 'true', { timeout: 10_000 })
    await expect(film).toHaveAttribute('data-phase', 'finale')
    await expect(theatre.getByRole('heading', { name: 'Thank you.' })).toBeVisible()
    expect(await theatre.evaluate(el => [el.scrollWidth === el.clientWidth, el.scrollHeight === el.clientHeight])).toEqual([true, true])
    await page.keyboard.press('Escape')
    await expect(theatre).toHaveCount(0)
    await expect(opening).toBeFocused()
    await expect(stage(page, 'Credit Passport booklet').getByRole('status')).toContainText('01–02')
    expect(await saved()).toBe(previous)

    const phone = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    try {
      const mobile = await phone.newPage()
      await enter(mobile)
      await nav(mobile, 'Passport').tap()
      await mobile.getByRole('button', { name: 'Presentation credits' }).tap()
      const credits = mobile.getByRole('dialog')
      await expect(credits.locator('.credits-film')).toHaveAttribute('data-phase', 'team')
      for (const name of ['Mounika', 'Kamsi', 'Pranave', 'Krishna']) {
        await expect(credits.getByText(name, { exact: true })).toBeInViewport()
      }
      await expect(credits).toHaveAttribute('data-complete', 'true')
      await expect(credits.getByRole('heading', { name: 'Thank you.' })).toBeInViewport()
      await mobile.setViewportSize({ width: 568, height: 320 })
      await expect(credits.getByRole('heading', { name: 'Thank you.' })).toBeInViewport()
      await credits.getByRole('button', { name: 'Return to Passport' }).tap()
      await expect(credits).toHaveCount(0)
    } finally { await phone.close() }
  })

  test('archives the earlier unsettled issue and revises only the matching synthetic records', async ({ page }) => {
    await complete(page)
    await page.getByRole('checkbox', { name: /Allow local sharing/ }).check()
    await share(page, /Housing partner/i, '7', 'summary')
    const before = await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('creditbridge-journey-v2')!)
      for (const rows of [saved.workspace.accounts, saved.workspace.passport.records]) {
        for (const row of rows) {
          if (row.id !== 'hdfc-regalia' && row.id !== 'icici-coral') continue
          row.balance = row.id === 'hdfc-regalia' ? 1240 : 870
          delete row.settled
        }
      }
      localStorage.setItem('creditbridge-journey-v2', JSON.stringify(saved))
      return saved.workspace.passport.id
    })
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Ready for issuance' })).toBeVisible()
    await page.getByText('Previous issues', { exact: false }).click()
    await page.getByRole('button', { name: `View ${before}` }).click()
    const archive = page.getByRole('dialog')
    await archive.getByRole('button', { name: 'Next Passport spread' }).click()
    await expect(archive.getByRole('article', { name: /^Page 3/ })).toContainText('$2,110 USD')
    await page.keyboard.press('Escape')
    await nav(page, 'Credit').click()
    await expect(page.getByRole('region', { name: 'Financial overview' })).toContainText('Settled credit accounts')
    await expect(ledger(page).getByText('Settled in full')).toHaveCount(2)
    await expect(page.locator('.result-score [aria-hidden]')).toHaveText('695')
    await generating(page).click()
    await expect(page).toHaveURL(/passport\?open=1/)
    await expect(page.locator('.publication-id')).not.toContainText(before)
    await expect(page.locator('.permission-rows li')).toContainText('Revoked')
  })

  test('does not open an unsaved Passport and retries issuance after storage recovers', async ({ page }) => {
    await enter(page)
    await connect(page)
    await page.getByRole('button', { name: 'Generate estimated credit score' }).click()
    await expect(generating(page)).toBeVisible()
    await page.evaluate(() => {
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key === 'creditbridge-journey-v2') throw new DOMException('Storage rejected', 'QuotaExceededError')
        save.call(this, key, value)
      }
      window.addEventListener('creditbridge-test-restore-storage', () => { Storage.prototype.setItem = save }, { once: true })
    })
    await generating(page).click()
    const press = stage(page, 'Credit Passport generation')
    await expect(press.getByRole('alert')).toContainText('The Passport could not be saved')
    await expect(page).toHaveURL(/app\/credit/)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('creditbridge-journey-v2')!).workspace.passport)).toBeNull()
    await page.evaluate(() => window.dispatchEvent(new Event('creditbridge-test-restore-storage')))
    await press.getByRole('button', { name: 'Try again' }).click()
    await expect(page).toHaveURL(/passport\?open=1/)
    await expect(stage(page, 'Credit Passport booklet').getByRole('status')).toContainText('01–02 / 04')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('creditbridge-journey-v2')!).workspace.passport.id)).toMatch(/^CB-/)
  })

  test('migrates a completed two-document journey and requires new authorization for single-document state', async ({ page }) => {
    await complete(page)
    const original = await page.evaluate(() => JSON.parse(localStorage.getItem('creditbridge-journey-v2')!))
    const legacy = { ...original, workspace: { ...original.workspace, financialAuthorization: undefined,
      verification: { verified: true, document: 'Study Permit', originDocument: 'Indian Passport', date: new Date().toISOString() } } }
    await page.evaluate(value => localStorage.setItem('creditbridge-journey-v2', JSON.stringify(value)), legacy)
    await page.goto('/app/credit')
    await expect(ledger(page).locator('.account-trigger')).toHaveCount(5)
    await expect(viewPassport(page)).toBeVisible()
    const incomplete = { ...legacy, workspace: { ...legacy.workspace, verification: { ...legacy.workspace.verification, originDocument: undefined } } }
    await page.evaluate(value => localStorage.setItem('creditbridge-journey-v2', JSON.stringify(value)), incomplete)
    await page.reload()
    await expect(confirming(page)).toBeVisible()
    await nav(page, 'Passport').click()
    await expect(page.getByText('Previous issue', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Share Passport' })).toBeDisabled()
  })
})
