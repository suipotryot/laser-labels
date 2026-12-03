import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { hardwareTypes } from '../../src/catalog/hardwareTypes.js';
import { usageTypes } from '../../src/catalog/usageTypes.js';
import { translate } from '../../src/i18n/translate.js';

const FONT_LOADING_FAILURE_NOTICE = translate('fr', 'notice.fontLoadingFailure');
const SMALL_DETAILS_NOTICE = translate('fr', 'notice.smallDetails');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(previewSvgOf(page)).toHaveCount(1);
});

async function fillScrewLabel(page) {
  await page.getByLabel('Largeur (mm)').fill('60');
  await page.getByLabel('Hauteur (mm)').fill('20');
  await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });
  await page.getByLabel("Type d'empreinte").selectOption({ label: 'Pozidriv' });
  await page.getByLabel("Taille d'empreinte").selectOption('PZ2');
  await page.getByLabel('Dimensions de la pièce').fill('3,5x50');
}

function previewSvgOf(page) {
  return page.locator('#preview svg');
}

async function copiedImageUrlOf(page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copier pour boxes.js' }).click();
  return page.evaluate(() => navigator.clipboard.readText());
}

function downloadButtonOf(page) {
  return page.locator('#download');
}

async function downloadLabel(page) {
  const downloadPromise = page.waitForEvent('download');
  await downloadButtonOf(page).click();
  return downloadPromise;
}

function textPathsOf(page) {
  return previewSvgOf(page).locator('path[aria-label]');
}

function textLinesOf(page) {
  return textPathsOf(page).evaluateAll((paths) => paths.map((path) => path.getAttribute('aria-label')));
}

const ROUNDING_TOLERANCE_MILLIMETERS = 0.001;

function isInsideZone(box, zone) {
  return box.left >= zone.x - ROUNDING_TOLERANCE_MILLIMETERS
    && box.right <= zone.x + zone.width + ROUNDING_TOLERANCE_MILLIMETERS
    && box.top >= zone.y - ROUNDING_TOLERANCE_MILLIMETERS
    && box.bottom <= zone.y + zone.height + ROUNDING_TOLERANCE_MILLIMETERS;
}

function areOverlapping(first, second) {
  return first.left < second.right && second.left < first.right && first.top < second.bottom && second.top < first.bottom;
}

function silhouetteBoxOf(page) {
  return previewSvgOf(page).locator('path[data-hardware-outline]').evaluate((path) => {
    const { x, y, width, height } = path.getBBox();
    return { left: x, top: y, right: x + width, bottom: y + height };
  });
}

function textBoxesOf(page) {
  return textPathsOf(page).evaluateAll((paths) => paths.map((path) => {
    const { x, y, width, height } = path.getBBox();
    return { left: x, top: y, right: x + width, bottom: y + height };
  }));
}

test.describe('preview', () => {
  test('should draw the label as soon as the page opens', async ({ page }) => {
    await expect(previewSvgOf(page)).toHaveAttribute('width', '60mm');
  });

  test('should need no button to draw the label', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Générer' })).toHaveCount(0);
  });

  test('should redraw the label as soon as a field changes', async ({ page }) => {
    await page.getByLabel('Dimensions de la pièce').fill('4x40');

    await expect(textPathsOf(page)).toHaveAttribute('aria-label', '4x40');
  });

  test('should keep the label drawn when Enter is pressed in a field', async ({ page }) => {
    await page.getByLabel('Dimensions de la pièce').fill('4x40');

    await page.getByLabel('Dimensions de la pièce').press('Enter');

    await expect(textPathsOf(page)).toHaveAttribute('aria-label', '4x40');
    await expect(page.getByLabel('Dimensions de la pièce')).toHaveValue('4x40');
  });

  test('should show the label sized in millimeters with its text lines', async ({ page }) => {
    await fillScrewLabel(page);

    const preview = previewSvgOf(page);
    await expect(preview).toHaveAttribute('width', '60mm');
    await expect(preview).toHaveAttribute('height', '20mm');
    expect(await textLinesOf(page)).toEqual(['3,5x50', 'PZ2']);
  });

  test('should show every line and every fill in black, as the engraving will look, while the downloaded file keeps its colors', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Extérieur').check();

    const paints = await page.locator('#preview svg path').evaluateAll((paths) => paths.map((path) => {
      const { fill, stroke } = getComputedStyle(path);
      return { fill, stroke, declaredFill: path.getAttribute('fill') };
    }));
    const blackOrNone = (paint) => paint === 'rgb(0, 0, 0)' || paint === 'none';
    expect(paints.length).toBeGreaterThan(0);
    expect(paints.every(({ fill, stroke }) => blackOrNone(fill) && blackOrNone(stroke))).toBe(true);
    expect(paints.some(({ declaredFill }) => declaredFill === '#0000ff')).toBe(true);
    const downloadedSvg = await readFile(await (await downloadLabel(page)).path(), 'utf8');
    expect(downloadedSvg).toContain('stroke="#ff0000"');
    expect(downloadedSvg).toContain('fill="#0000ff"');
  });

  test('should draw the icon of the chosen drive just above its size', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Torx inviolable' });
    await page.getByLabel("Taille d'empreinte").selectOption('T20H');

    const driveIcon = page.locator('#preview svg path[data-drive-icon]');
    await expect(driveIcon).toHaveAttribute('data-drive-icon', 'torxTamperResistant');
    const iconBottom = await driveIcon.evaluate((path) => path.getBBox().y + path.getBBox().height);
    const [, driveSizeBox] = await textBoxesOf(page);
    expect(iconBottom).toBeLessThan(driveSizeBox.top);
  });

  test('should center a drawing that stands alone on the label', async ({ page }) => {
    await page.getByLabel('Largeur (mm)').fill('45');
    await page.getByLabel('Hauteur (mm)').fill('10');
    await page.getByLabel('Type de quincaillerie').selectOption({ label: translate('fr', 'hardware.nail') });
    await page.getByLabel('Dimensions de la pièce').fill('');

    await expect(previewSvgOf(page).locator('path[data-hardware-outline="nail"]')).toHaveCount(1);
    const silhouetteBox = await silhouetteBoxOf(page);
    expect(silhouetteBox.left).toBeCloseTo(45 - silhouetteBox.right, 2);
    expect(silhouetteBox.right - silhouetteBox.left).toBeGreaterThan(30);
  });

  test('should explain an invalid width while keeping the last valid label greyed out', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Largeur (mm)').fill('abc');

    await expect(page.getByRole('alert')).toHaveText('La largeur doit être un nombre positif (en mm).');
    await expect(textPathsOf(page)).toHaveCount(2);
    await expect(page.locator('#preview')).toHaveClass(/is-outdated/);
  });

  test('should list the characters the font cannot engrave while keeping the last valid label greyed out', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Dimensions de la pièce').fill('⌀6 j́');

    await expect(page.getByRole('alert')).toHaveText('Ces caractères ne peuvent pas être gravés : ⌀ ́');
    await expect(page.locator('#preview')).toHaveClass(/is-outdated/);
  });

  test('should not announce the same error again while the field stays invalid', async ({ page }) => {
    await page.getByLabel('Largeur (mm)').fill('abc');
    await page.locator('#error-message').evaluate((errorMessage) => {
      globalThis.errorMessageChanges = 0;
      new globalThis.MutationObserver((changes) => {
        globalThis.errorMessageChanges += changes.length;
      }).observe(errorMessage, { childList: true, characterData: true, subtree: true });
    });

    await page.getByLabel('Largeur (mm)').pressSequentially('de');

    await expect(page.getByRole('alert')).toHaveText('La largeur doit être un nombre positif (en mm).');
    expect(await page.evaluate(() => globalThis.errorMessageChanges)).toBe(0);
  });

  test('should clear the previous error once the field is valid again', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Largeur (mm)').fill('abc');

    await page.getByLabel('Largeur (mm)').fill('60');

    await expect(page.getByRole('alert')).toBeEmpty();
    await expect(previewSvgOf(page)).toHaveCount(1);
    await expect(page.locator('#preview')).not.toHaveClass(/is-outdated/);
  });

  test('should draw a frame when the frame box is checked', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Cadre').check();

    await expect(page.locator('#preview svg path[data-frame]')).toHaveCount(1);
  });

  test('should write the text above the lying silhouette of a label taller than wide', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Largeur (mm)').fill('20');
    await page.getByLabel('Hauteur (mm)').fill('60');

    const silhouetteBox = await silhouetteBoxOf(page);
    expect(silhouetteBox.right - silhouetteBox.left).toBeGreaterThan(3 * (silhouetteBox.bottom - silhouetteBox.top));
    for (const textBox of await textBoxesOf(page)) {
      expect(textBox.bottom).toBeLessThan(silhouetteBox.top);
    }
  });

  test('should keep long dimensions inside the label, clear of the silhouette', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Aucune' });
    await page.getByLabel('Dimensions de la pièce').fill('M5 x 52 tête fraisée inox A2');

    const label = { x: 0, y: 0, width: 60, height: 20 };
    const silhouetteBox = await silhouetteBoxOf(page);
    const textBoxes = await textBoxesOf(page);
    expect(textBoxes).toHaveLength(1);
    for (const textBox of textBoxes) {
      expect(isInsideZone(textBox, label)).toBe(true);
      expect(areOverlapping(textBox, silhouetteBox)).toBe(false);
    }
  });

  test('should still draw a label whose text is too small to read, with a notice', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Aucune' });
    await page.getByLabel('Largeur (mm)').fill('15');
    await page.getByLabel('Hauteur (mm)').fill('8');
    await page.getByLabel('Dimensions de la pièce').fill('M5 x 52 tête fraisée');

    expect(await textLinesOf(page)).toEqual(['M5 x 52 tête fraisée']);
    await expect(page.getByText(SMALL_DETAILS_NOTICE)).toBeVisible();
  });

  test('should still draw a label whose drive icon is too detailed to engrave, with a notice', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Largeur (mm)').fill('25');
    await page.getByLabel('Hauteur (mm)').fill('8');
    await page.getByLabel('Dimensions de la pièce').fill('3x16');

    await expect(page.locator('#preview svg path[data-drive-icon]')).toHaveCount(1);
    await expect(page.getByText(SMALL_DETAILS_NOTICE)).toBeVisible();
  });

  test('should clear the preview and explain an unexpected error instead of keeping the previous label', async ({ page }) => {
    await page.locator('#preview').evaluate((preview) => {
      Object.defineProperty(preview, 'innerHTML', { set: () => { throw new Error('Display broken'); } });
    });

    await page.getByLabel('Dimensions de la pièce').fill('4x40');

    await expect(page.getByRole('alert')).toHaveText("Une erreur inattendue empêche de dessiner l'étiquette.");
    await expect(previewSvgOf(page)).toHaveCount(0);
    await expect(downloadButtonOf(page)).toBeDisabled();
  });

  test('should tell the font is loading until the label can be drawn', async ({ page }) => {
    await page.addInitScript(() => {
      globalThis.fetch = () => new Promise(() => {});
    });

    await page.reload();

    await expect(page.getByRole('status')).toHaveText('Chargement de la police de gravure…');
  });

  test('should explain that no label can be drawn when the font fails to load', async ({ page }) => {
    await page.addInitScript(() => {
      globalThis.fetch = () => Promise.reject(new Error('Network down'));
    });

    await page.reload();

    await expect(page.getByRole('alert')).toHaveText(FONT_LOADING_FAILURE_NOTICE);
    await expect(previewSvgOf(page)).toHaveCount(0);
    await expect(downloadButtonOf(page)).toBeDisabled();
  });

  test('should explain that no label can be drawn when the font cannot be found', async ({ page }) => {
    await page.addInitScript(() => {
      globalThis.fetch = () => Promise.resolve(new Response(null, { status: 404 }));
    });

    await page.reload();

    await expect(page.getByRole('alert')).toHaveText(FONT_LOADING_FAILURE_NOTICE);
    await expect(previewSvgOf(page)).toHaveCount(0);
    await expect(downloadButtonOf(page)).toBeDisabled();
  });
});

test.describe('hardware type select', () => {
  test('should draw the silhouette of every hardware type of the catalog', async ({ page }) => {
    await fillScrewLabel(page);

    for (const { key } of hardwareTypes) {
      await page.getByLabel('Type de quincaillerie').selectOption({ label: translate('fr', `hardware.${key}`) });

      await expect(previewSvgOf(page).locator('path[data-hardware-outline]')).toHaveAttribute('data-hardware-outline', key);
    }
  });

  test('should list the hardware types in alphabetical order of the chosen language', async ({ page }) => {
    const optionTexts = () => page.locator('#hardware-type option').allTextContents();
    const alphabetically = (language) => (first, second) => first.localeCompare(second, language);

    const frenchNames = await optionTexts();
    expect(frenchNames).toEqual([...frenchNames].sort(alphabetically('fr')));

    await page.getByLabel('Langue').selectOption('en');

    const englishNames = await optionTexts();
    expect(englishNames).toEqual([...englishNames].sort(alphabetically('en')));
  });

  for (const hardwareName of ['Écrou', 'Tire-fond', 'Crochet droit', 'Cheville à frapper']) {
    test(`should hide the drive fields for hardware without drive (${hardwareName})`, async ({ page }) => {
      await fillScrewLabel(page);

      await page.getByLabel('Type de quincaillerie').selectOption({ label: hardwareName });

      await expect(page.getByLabel("Type d'empreinte")).toBeHidden();
    });
  }

  test('should leave the hidden drive out of the label', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Écrou' });
    await page.getByLabel('Dimensions de la pièce').fill('M6');

    expect(await textLinesOf(page)).toEqual(['M6']);
  });

  test('should drop the drive from the label as soon as a hardware without drive is chosen', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Écrou' });

    expect(await textLinesOf(page)).toEqual(['3,5x50']);
    await expect(page.locator('#preview svg path[data-drive-icon]')).toHaveCount(0);
  });

  test('should show the drive fields again when coming back to a screw', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Écrou' });

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });

    await expect(page.getByLabel("Type d'empreinte")).toBeVisible();
  });
});

test.describe('usage checkboxes', () => {
  test('should draw no usage icon until a usage is ticked', async ({ page }) => {
    await expect(page.locator('#preview svg g[data-usage-icon]')).toHaveCount(0);
  });

  test('should draw the icon of every usage of the catalog once ticked', async ({ page }) => {
    for (const { key } of usageTypes) {
      await page.getByLabel(translate('fr', `usage.${key}`)).check();

      await expect(page.locator(`#preview svg g[data-usage-icon="${key}"]`)).toHaveCount(1);
    }
  });

  test('should remove the icon of a usage once unticked', async ({ page }) => {
    await page.getByLabel('Extérieur').check();

    await page.getByLabel('Extérieur').uncheck();

    await expect(page.locator('#preview svg g[data-usage-icon]')).toHaveCount(0);
  });

  function horizontalBoundsOf(locator) {
    return locator.evaluate((element) => {
      const { x, width } = element.getBBox();
      return { left: x, right: x + width };
    });
  }

  test('should draw the usages left of the drawing on a long label, and under it on a short one', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Extérieur').check();
    await page.getByLabel('Largeur (mm)').fill('100');
    await page.getByLabel('Hauteur (mm)').fill('10');

    await expect(page.locator('#preview svg g[data-usage-icon]')).toHaveCount(1);
    const usage = await horizontalBoundsOf(page.locator('#preview svg g[data-usage-icon]'));
    const drawing = await horizontalBoundsOf(page.locator('#preview svg path[data-hardware-outline]'));
    expect(usage.right).toBeLessThan(drawing.left);

    await page.getByLabel('Largeur (mm)').fill('45');

    await expect.poll(async () => {
      const usageOnShortLabel = await horizontalBoundsOf(page.locator('#preview svg g[data-usage-icon]'));
      const drawingOnShortLabel = await horizontalBoundsOf(page.locator('#preview svg path[data-hardware-outline]'));
      return usageOnShortLabel.right > drawingOnShortLabel.left;
    }).toBe(true);
  });
});

test.describe('partial thread switch', () => {
  function partialThreadSwitchOf(page, name = 'Filetage partiel') {
    return page.getByRole('switch', { name });
  }

  async function strokeCountOf(page) {
    const pathData = await previewSvgOf(page).locator('path[data-hardware-strokes]').getAttribute('d');
    return pathData.match(/M/g).length;
  }

  test('should be offered for a screw, a lag screw, a bolt and the hooks', async ({ page }) => {
    for (const hardwareName of ['Vis', 'Tire-fond', 'Boulon', 'Crochet', 'Crochet droit']) {
      await page.getByLabel('Type de quincaillerie').selectOption({ label: hardwareName });

      await expect(partialThreadSwitchOf(page)).toBeVisible();
    }
  });

  test('should be hidden for hardware without a thread length', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Écrou' });

    await expect(partialThreadSwitchOf(page)).toBeHidden();
  });

  test('should start unchecked, so that the thread is full', async ({ page }) => {
    for (const hardwareName of ['Vis', 'Tire-fond', 'Boulon', 'Crochet', 'Crochet droit']) {
      await page.getByLabel('Type de quincaillerie').selectOption({ label: hardwareName });

      await expect(partialThreadSwitchOf(page)).not.toBeChecked();
    }
  });

  test('should come before the usages and the drive in the form', async ({ page }) => {
    await fillScrewLabel(page);

    const switchBox = await partialThreadSwitchOf(page).boundingBox();
    const firstUsageBox = await page.getByLabel('Métal').boundingBox();
    const driveTypeBox = await page.getByLabel("Type d'empreinte").boundingBox();

    expect(switchBox.y).toBeLessThan(firstUsageBox.y);
    expect(switchBox.y).toBeLessThan(driveTypeBox.y);
  });

  test('should draw fewer threads when a screw is partially threaded', async ({ page }) => {
    await fillScrewLabel(page);
    const fullCount = await strokeCountOf(page);

    await partialThreadSwitchOf(page).check();

    expect(await strokeCountOf(page)).toBeLessThan(fullCount);
  });

  test('should leave the label valid once a nut replaces a partially threaded screw', async ({ page }) => {
    await fillScrewLabel(page);
    await partialThreadSwitchOf(page).check();

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Écrou' });

    await expect(page.locator('#error-message')).toBeEmpty();
    await expect(previewSvgOf(page).locator('path[data-hardware-outline="nut"]')).toHaveCount(1);
  });

  test('should keep its state when the language changes', async ({ page }) => {
    await fillScrewLabel(page);
    await partialThreadSwitchOf(page).check();

    await page.getByLabel('Langue').selectOption('en');

    await expect(partialThreadSwitchOf(page, 'Partial thread')).toBeChecked();
  });

  test('should be kept in the image URL', async ({ page }) => {
    await fillScrewLabel(page);

    expect(await copiedImageUrlOf(page)).toMatch(/threadLength=full/);

    await partialThreadSwitchOf(page).check();
    expect(await copiedImageUrlOf(page)).toMatch(/threadLength=partial/);
  });
});

test.describe('flat wrench select', () => {
  async function chooseNutWithWrench(page, size) {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Écrou' });
    await page.getByLabel('Clé plate (mm)').selectOption(size);
  }

  test('should offer no wrench and the usual wrench sizes for a nut, a bolt and a lag screw', async ({ page }) => {
    for (const hardwareName of ['Écrou', 'Boulon', 'Tire-fond']) {
      await page.getByLabel('Type de quincaillerie').selectOption({ label: hardwareName });

      await expect(page.getByLabel('Clé plate (mm)').locator('option')).toHaveText(['Aucune', '7', '8', '10', '13', '17', '19', '24']);
    }
  });

  test('should be hidden for hardware without a wrench', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });

    await expect(page.getByLabel('Clé plate (mm)')).toBeHidden();
  });

  test('should draw the wrench icon and its size in the preview', async ({ page }) => {
    await chooseNutWithWrench(page, '13');

    await expect(previewSvgOf(page).locator('path[data-wrench-icon]')).toHaveCount(1);
    await expect(previewSvgOf(page).locator('path[aria-label="13"]')).toHaveCount(1);
  });

  test('should draw no wrench icon while no wrench is chosen', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Écrou' });

    await expect(previewSvgOf(page).locator('path[data-wrench-icon]')).toHaveCount(0);
  });

  test('should be kept in the image URL', async ({ page }) => {
    await chooseNutWithWrench(page, '17');

    expect(await copiedImageUrlOf(page)).toMatch(/wrenchSize=17/);
  });

  test('should leave the label valid and without wrench once a screw replaces a nut with a wrench', async ({ page }) => {
    await chooseNutWithWrench(page, '13');

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });

    await expect(page.locator('#error-message')).toBeEmpty();
    await expect(previewSvgOf(page).locator('path[data-wrench-icon]')).toHaveCount(0);
  });

  test('should keep the chosen size when the language changes', async ({ page }) => {
    await chooseNutWithWrench(page, '19');

    await page.getByLabel('Langue').selectOption('en');

    await expect(page.getByLabel('Flat wrench (mm)')).toHaveValue('19');
  });
});

test.describe('lost head checkbox', () => {
  function lostHeadCheckboxOf(page, name = "Tête d'homme") {
    return page.getByLabel(name);
  }

  async function silhouetteHeightOf(page) {
    const box = await previewSvgOf(page).locator('path[data-hardware-outline]').boundingBox();
    return box.height;
  }

  test('should be offered for a nail only', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });
    await expect(lostHeadCheckboxOf(page)).toBeVisible();
    await expect(lostHeadCheckboxOf(page)).not.toBeChecked();

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });
    await expect(lostHeadCheckboxOf(page)).toBeHidden();
  });

  test('should draw a narrower nail once ticked', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });
    const usualHeight = await silhouetteHeightOf(page);

    await lostHeadCheckboxOf(page).check();

    await expect.poll(() => silhouetteHeightOf(page)).toBeLessThan(usualHeight);
  });

  test('should be kept in the page URL', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });

    await lostHeadCheckboxOf(page).check();

    await expect(page).toHaveURL(/lostHead=true/);
  });

  test('should leave the label valid and unticked once a screw replaces a lost head nail', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });
    await lostHeadCheckboxOf(page).check();

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });

    await expect(page.locator('#error-message')).toBeEmpty();
    await expect(page).toHaveURL(/lostHead=false/);
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });
    await expect(lostHeadCheckboxOf(page)).not.toBeChecked();
  });

  test('should be ticked again when the page is opened from its URL', async ({ page }) => {
    await page.goto('/?width=60&height=20&hardwareType=nail&lostHead=true');

    await expect(lostHeadCheckboxOf(page)).toBeChecked();
  });

  test('should not come back ticked from a rejected URL once a nail is chosen', async ({ page }) => {
    await page.goto('/?width=60&height=20&hardwareType=screw&lostHead=true');
    await expect(page.locator('#error-message')).toHaveText(translate('fr', 'error.lostHead.notApplicable'));

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });

    await expect(lostHeadCheckboxOf(page)).not.toBeChecked();
  });

  test('should keep its state when the language changes', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });
    await lostHeadCheckboxOf(page).check();

    await page.getByLabel('Langue').selectOption('en');

    await expect(lostHeadCheckboxOf(page, 'Lost head')).toBeChecked();
  });
});

test.describe('round head checkbox', () => {
  function roundHeadCheckboxOf(page, name = 'Tête ronde') {
    return page.getByLabel(name);
  }

  async function curveCountOfSilhouette(page) {
    const outline = await previewSvgOf(page).locator('path[data-hardware-outline]').getAttribute('d');
    return outline.split('Q').length - 1;
  }

  test('should be offered for a screw and a bolt only', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });
    await expect(roundHeadCheckboxOf(page)).toBeVisible();
    await expect(roundHeadCheckboxOf(page)).not.toBeChecked();

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Boulon' });
    await expect(roundHeadCheckboxOf(page)).toBeVisible();

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });
    await expect(roundHeadCheckboxOf(page)).toBeHidden();
  });

  test('should round the head of the screw once ticked', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });
    const usualCurveCount = await curveCountOfSilhouette(page);

    await roundHeadCheckboxOf(page).check();

    await expect.poll(() => curveCountOfSilhouette(page)).toBeGreaterThan(usualCurveCount);
  });

  test('should be kept in the page URL', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Boulon' });

    await roundHeadCheckboxOf(page).check();

    await expect(page).toHaveURL(/roundHead=true/);
  });

  test('should leave the label valid and unticked once a nail replaces a round head screw', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });
    await roundHeadCheckboxOf(page).check();

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Clou' });

    await expect(page.locator('#error-message')).toBeEmpty();
    await expect(page).toHaveURL(/roundHead=false/);
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });
    await expect(roundHeadCheckboxOf(page)).not.toBeChecked();
  });

  test('should be ticked when the page is opened with a round head in its URL', async ({ page }) => {
    await page.goto('/?width=60&height=20&hardwareType=bolt&roundHead=true');

    await expect(roundHeadCheckboxOf(page)).toBeChecked();
  });

  test('should not come back ticked from a rejected URL once a screw is chosen', async ({ page }) => {
    await page.goto('/?width=60&height=20&hardwareType=nail&roundHead=true');
    await expect(page.locator('#error-message')).toHaveText(translate('fr', 'error.roundHead.notApplicable'));

    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });

    await expect(roundHeadCheckboxOf(page)).not.toBeChecked();
  });

  test('should keep its state when the language changes', async ({ page }) => {
    await page.getByLabel('Type de quincaillerie').selectOption({ label: 'Vis' });
    await roundHeadCheckboxOf(page).check();

    await page.getByLabel('Langue').selectOption('en');

    await expect(roundHeadCheckboxOf(page, 'Round head')).toBeChecked();
  });
});

test.describe('drive type select', () => {
  test('should offer the sizes of the chosen drive type', async ({ page }) => {
    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Torx' });

    await expect(page.getByLabel("Taille d'empreinte").locator('option')).toHaveText([
      'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T15', 'T20', 'T25', 'T27', 'T30', 'T40', 'T45', 'T50',
    ]);
  });

  test('should offer the usual tamper resistant Torx sizes', async ({ page }) => {
    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Torx inviolable' });

    await expect(page.getByLabel("Taille d'empreinte").locator('option')).toHaveText([
      'T8H', 'T9H', 'T10H', 'T15H', 'T20H', 'T25H', 'T27H', 'T30H', 'T40H', 'T45H', 'T50H',
    ]);
  });

  test('should offer no size when no drive is chosen', async ({ page }) => {
    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Torx' });

    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Aucune' });

    await expect(page.getByLabel("Taille d'empreinte").locator('option')).toHaveCount(0);
  });

  test('should draw the first size of a newly chosen drive type', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Torx' });

    expect(await textLinesOf(page)).toEqual(['3,5x50', 'T5']);
  });

  test('should let a screw label go without drive', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel("Type d'empreinte").selectOption({ label: 'Aucune' });

    expect(await textLinesOf(page)).toEqual(['3,5x50']);
  });
});

test.describe('download button', () => {
  test('should say it downloads an SVG', async ({ page }) => {
    await expect(downloadButtonOf(page)).toHaveText('Télécharger en SVG');
  });

  test('should be enabled once the label is drawn', async ({ page }) => {
    await expect(downloadButtonOf(page)).toBeEnabled();
  });

  test('should download the drawn SVG under a name describing its content', async ({ page }) => {
    await fillScrewLabel(page);

    const download = await downloadLabel(page);

    expect(download.suggestedFilename()).toBe('vis-3,5x50-pz2.svg');
    const downloadedSvg = await readFile(await download.path(), 'utf8');
    expect(downloadedSvg).toContain('width="60mm"');
    expect(downloadedSvg).toContain('aria-label="3,5x50"');
    expect(downloadedSvg).not.toContain('<text');
  });

  test('should download the label as drawn after the latest change', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Dimensions de la pièce').fill('4x40');

    const download = await downloadLabel(page);

    expect(download.suggestedFilename()).toBe('vis-4x40-pz2.svg');
    expect(await readFile(await download.path(), 'utf8')).toContain('aria-label="4x40"');
  });

  test('should be disabled while a field is invalid', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Largeur (mm)').fill('abc');

    await expect(downloadButtonOf(page)).toBeDisabled();
  });
});

test.describe('copy for boxes.js button', () => {
  function copyForBoxesButtonOf(page) {
    return page.getByRole('button', { name: 'Copier pour boxes.js' });
  }

  test('should copy the URL that generates the drawn label', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await fillScrewLabel(page);

    await copyForBoxesButtonOf(page).click();

    const imageUrl = new URL(await page.evaluate(() => navigator.clipboard.readText()));
    expect(imageUrl.searchParams.get('mode')).toBe('image');
    expect(imageUrl.searchParams.get('dimensions')).toBe('3,5x50');
  });

  test('should confirm the copy', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    await copyForBoxesButtonOf(page).click();

    await expect(page.getByRole('button', { name: 'URL copiée !' })).toBeVisible();
  });

  test('should be disabled while a field is invalid', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Largeur (mm)').fill('abc');

    await expect(copyForBoxesButtonOf(page)).toBeDisabled();
  });

  test('should report the failure when the clipboard refuses the copy', async ({ page }) => {
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error('clipboard refused'));
    });
    const pageErrorPromise = page.waitForEvent('pageerror');

    await copyForBoxesButtonOf(page).click();

    expect((await pageErrorPromise).message).toBe('clipboard refused');
    await expect(page.locator('#error-message')).toHaveText("Impossible de copier l'URL.");
  });

  test('should keep confirming for the full duration after a second click', async ({ page }) => {
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.resolve();
    });
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    await copyForBoxesButtonOf(page).click();
    await page.clock.runFor(1500);
    await page.getByRole('button', { name: 'URL copiée !' }).click();

    await page.clock.runFor(1000);

    await expect(page.getByRole('button', { name: 'URL copiée !' })).toBeVisible();
  });

  test('should show its usual text again once a field becomes invalid', async ({ page }) => {
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.resolve();
    });
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    await copyForBoxesButtonOf(page).click();

    await page.getByLabel('Largeur (mm)').fill('abc');

    await expect(copyForBoxesButtonOf(page)).toBeVisible();
  });
});

test.describe('copy URL button', () => {
  function copyPageUrlButtonOf(page) {
    return page.getByRole('button', { name: "Copier l'URL" });
  }

  test('should copy the web URL that opens the form on the drawn label', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await fillScrewLabel(page);

    await copyPageUrlButtonOf(page).click();

    const pageUrl = new URL(await page.evaluate(() => navigator.clipboard.readText()));
    expect(pageUrl.origin).toBe(new URL(page.url()).origin);
    expect(pageUrl.searchParams.has('mode')).toBe(false);
    expect(Object.fromEntries(pageUrl.searchParams)).toMatchObject({
      width: '60',
      height: '20',
      hardwareType: 'screw',
      dimensions: '3,5x50',
    });
  });

  test('should confirm only the copy of the page URL', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    await copyPageUrlButtonOf(page).click();

    await expect(page.getByRole('button', { name: 'URL copiée !' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Copier pour boxes.js' })).toBeVisible();
  });

  test('should be disabled while a field is invalid', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Largeur (mm)').fill('abc');

    await expect(copyPageUrlButtonOf(page)).toBeDisabled();
  });

  test('should report the failure when the clipboard refuses the copy', async ({ page }) => {
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error('clipboard refused'));
    });
    const pageErrorPromise = page.waitForEvent('pageerror');

    await copyPageUrlButtonOf(page).click();

    expect((await pageErrorPromise).message).toBe('clipboard refused');
    await expect(page.locator('#error-message')).toHaveText("Impossible de copier l'URL.");
  });
});

test.describe('image URL', () => {
  test('should not be shown in a field of the page', async ({ page }) => {
    await fillScrewLabel(page);

    await expect(page.getByLabel("URL de l'image")).toHaveCount(0);
  });

  test('should be the URL of the page in image mode, for the drawn label', async ({ page }) => {
    await fillScrewLabel(page);

    const imageUrl = new URL(await copiedImageUrlOf(page));

    expect(imageUrl.origin).toBe(new URL(page.url()).origin);
    expect(Object.fromEntries(imageUrl.searchParams)).toMatchObject({
      mode: 'image',
      width: '60',
      height: '20',
      hardwareType: 'screw',
      driveType: 'pozidriv',
      driveSize: 'PZ2',
      dimensions: '3,5x50',
    });
  });
});

test.describe('language select', () => {
  function languageSelectOf(page) {
    return page.locator('#language');
  }

  async function switchToEnglish(page) {
    await languageSelectOf(page).selectOption('en');
  }

  test('should show the form in French by default', async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.getByLabel('Largeur (mm)')).toBeVisible();
  });

  test('should translate the form once English is chosen', async ({ page }) => {
    await switchToEnglish(page);

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByLabel('Width (mm)')).toBeVisible();
    await expect(page.getByLabel('Hardware type').locator('option', { hasText: 'Eye screw' })).toHaveCount(1);
    await expect(page.getByLabel('Outdoor')).toBeVisible();
    await expect(downloadButtonOf(page)).toHaveText('Download as SVG');
  });

  test('should explain an invalid field in the chosen language', async ({ page }) => {
    await switchToEnglish(page);

    await page.getByLabel('Width (mm)').fill('abc');

    await expect(page.getByRole('alert')).toHaveText('The width must be a positive number (in mm).');
  });

  test('should explain the current error in the new language once it is chosen', async ({ page }) => {
    await page.getByLabel('Largeur (mm)').fill('abc');

    await switchToEnglish(page);

    await expect(page.getByRole('alert')).toHaveText('The width must be a positive number (in mm).');
  });

  test('should download the file under a name in the chosen language', async ({ page }) => {
    await switchToEnglish(page);
    await page.getByLabel('Part dimensions').fill('3,5x50');
    await page.getByLabel('Concrete / masonry').check();

    const download = await downloadLabel(page);

    expect(download.suggestedFilename()).toBe('screw-3,5x50-concrete-masonry.svg');
  });

  test('should keep the chosen hardware, drive and usages when the language changes', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Extérieur').check();

    await switchToEnglish(page);

    await expect(page.getByLabel('Hardware type')).toHaveValue('screw');
    await expect(page.getByLabel('Drive type')).toHaveValue('pozidriv');
    await expect(page.getByLabel('Drive size')).toHaveValue('PZ2');
    await expect(page.getByLabel('Outdoor')).toBeChecked();
  });

  test('should start in French and warn when the stored language is not supported', async ({ page }) => {
    const warnings = [];
    page.on('console', (message) => message.type() === 'warning' && warnings.push(message.text()));
    await page.evaluate(() => localStorage.setItem('laser-labels.language', 'de'));

    await page.reload();

    await expect(page.getByLabel('Largeur (mm)')).toBeVisible();
    expect(warnings.join(' ')).toContain('Unknown language: de');
  });

  test('should remember the chosen language after a reload', async ({ page }) => {
    await switchToEnglish(page);

    await page.reload();

    await expect(languageSelectOf(page)).toHaveValue('en');
    await expect(page.getByLabel('Width (mm)')).toBeVisible();
  });
});

test.describe('page URL', () => {
  test('should describe the label being edited without leaving the page', async ({ page }) => {
    await fillScrewLabel(page);
    await expect(page).toHaveURL(/dimensions=3%2C5x50/);

    const pageUrl = new URL(page.url());

    expect(Object.fromEntries(pageUrl.searchParams)).toMatchObject({
      width: '60',
      height: '20',
      hardwareType: 'screw',
      driveType: 'pozidriv',
      driveSize: 'PZ2',
      dimensions: '3,5x50',
    });
    expect(pageUrl.searchParams.has('mode')).toBe(false);
  });

  test('should keep following the label while a field is invalid', async ({ page }) => {
    await fillScrewLabel(page);

    await page.getByLabel('Largeur (mm)').fill('abc');

    await expect(page).toHaveURL(/width=abc/);
  });

  test('should bring back the same label when the page is reloaded', async ({ page }) => {
    await fillScrewLabel(page);
    await page.getByLabel('Métal').check();
    await page.getByRole('switch', { name: 'Filetage partiel' }).check();
    await page.getByLabel('Cadre').check();
    const labelBefore = await previewSvgOf(page).evaluate((svg) => svg.outerHTML);
    await expect(page).toHaveURL(/hasFrame=true.*usages=metal|usages=metal.*hasFrame=true/);

    await page.reload();

    await expect(previewSvgOf(page)).toHaveCount(1);
    expect(await previewSvgOf(page).evaluate((svg) => svg.outerHTML)).toBe(labelBefore);
    await expect(page.getByLabel('Dimensions de la pièce')).toHaveValue('3,5x50');
    await expect(page.getByLabel('Métal')).toBeChecked();
  });

  test('should open the label described by the URL', async ({ page }) => {
    await page.goto('/?width=80&height=25&hardwareType=nut&wrenchSize=13&usages=metal&hasFrame=true&dimensions=M8');

    await expect(page.getByLabel('Largeur (mm)')).toHaveValue('80');
    await expect(page.getByLabel('Type de quincaillerie')).toHaveValue('nut');
    await expect(page.getByLabel('Clé plate (mm)')).toHaveValue('13');
    await expect(previewSvgOf(page).locator('path[data-wrench-icon]')).toHaveCount(1);
    await expect(previewSvgOf(page).locator('path[aria-label="M8"]')).toHaveCount(1);
  });

  test('should explain a URL that does not describe a valid label and keep the usual form', async ({ page }) => {
    await page.goto('/?width=80&height=25&hardwareType=spaceship');

    await expect(page.locator('#error-message')).toHaveText(translate('fr', 'error.hardwareType.unknown'));
    await expect(page.getByLabel('Largeur (mm)')).toHaveValue('60');
    await expect(downloadButtonOf(page)).toBeEnabled();
    await expect(page.locator('#preview')).not.toHaveClass(/is-outdated/);
  });

  test('should leave an invalid URL as it is until the label is edited', async ({ page }) => {
    await page.goto('/?width=80&height=25&hardwareType=spaceship');
    await expect(page.locator('#error-message')).toHaveText(translate('fr', 'error.hardwareType.unknown'));

    expect(page.url()).toContain('hardwareType=spaceship');

    await page.getByLabel('Largeur (mm)').fill('70');
    await expect(page).toHaveURL(/width=70.*hardwareType=screw/);
  });

  test('should not rewrite the URL at every keystroke', async ({ page }) => {
    await page.evaluate(() => {
      window.replaceStateCalls = 0;
      const replaceState = history.replaceState.bind(history);
      history.replaceState = (...parameters) => {
        window.replaceStateCalls += 1;
        return replaceState(...parameters);
      };
    });

    await page.getByLabel('Dimensions de la pièce').pressSequentially('12345678', { delay: 0 });

    await expect(page).toHaveURL(/dimensions=12345678/);
    expect(await page.evaluate(() => window.replaceStateCalls)).toBeLessThanOrEqual(3);
  });

  test('should explain a URL that lacks a required field', async ({ page }) => {
    await page.goto('/?width=80&hardwareType=nut');

    await expect(page.locator('#error-message')).toHaveText(translate('fr', 'error.height.missing'));
  });

  test('should not change the image URL given to boxes.js', async ({ page }) => {
    await page.goto('/?width=80&height=25&hardwareType=nut');

    const imageUrl = new URL(await copiedImageUrlOf(page));

    expect(imageUrl.searchParams.get('mode')).toBe('image');
    expect(imageUrl.searchParams.get('width')).toBe('80');
  });
});
