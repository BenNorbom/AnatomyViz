import { test, expect } from '@playwright/test'
import path from 'node:path'
import { launch, waitFor3D, SHOTS } from './helpers'

test('explore renders the default body and orientation readout is correct', async () => {
  const { app, page, errors } = await launch()
  await page.getByTestId('nav-explore').click()
  await waitFor3D(page)
  await page.screenshot({ path: path.join(SHOTS, '01-explore-anterior.png') })
  await expect(page.locator('#orient')).toContainText('Anterior view')
  await expect(page.locator('#orient')).toContainText("Patient's LEFT is on your right")
  // search + focus a structure
  await page.getByPlaceholder('Search structures…').fill('deltoid')
  await page.getByRole('button', { name: /^Deltoid/ }).first().click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(SHOTS, '02-explore-deltoid.png') })
  await page.getByRole('button', { name: 'Muscles' }).click()
  await page.getByPlaceholder('Search structures…').fill('')
  await page.getByRole('button', { name: 'Reset view' }).click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(SHOTS, '03-explore-bones.png') })
  expect(errors.filter((e) => !/DevTools|Autofill/.test(e))).toEqual([])
  await app.close()
})
