import { hardwareTypes, findHardwareType } from './catalog/hardwareTypes.js';
import { driveTypes, findDriveType, NO_DRIVE } from './catalog/driveTypes.js';
import { usageTypes } from './catalog/usageTypes.js';
import { NO_WRENCH, wrenchSizes } from './catalog/wrenchSizes.js';
import { FULL_THREAD, PARTIAL_THREAD, USUAL_THREAD_LENGTH } from './catalog/threadLengths.js';
import { readLabelSpec, LabelSpecError } from './label/labelSpec.js';
import { describeLabelSpecError } from './label/errorMessages.js';
import { renderLabel } from './label/renderLabel.js';
import { hasDetailsTooSmallToEngrave } from './label/labelReadability.js';
import { buildFileName } from './label/fileName.js';
import { buildLabelFieldsQuery, readLabelFieldsFromQuery } from './label/labelFieldsQuery.js';
import { buildPageUrl } from './label/pageUrl.js';
import { downloadSvg } from './download.js';
import { loadEngravingFont } from './text/loadEngravingFont.js';
import { languages, translate } from './i18n/translate.js';
import { readStoredLanguage, storeLanguage } from './i18n/storedLanguage.js';

const DEFAULT_HARDWARE_TYPE = 'screw';

let language = readStoredLanguage(localStorage);

function textFor(key, parameters) {
  return translate(language, key, parameters);
}

const form = document.getElementById('label-form');
const languageSelect = document.getElementById('language');
const widthInput = document.getElementById('width');
const heightInput = document.getElementById('height');
const hasFrameCheckbox = document.getElementById('has-frame');
const hardwareTypeSelect = document.getElementById('hardware-type');
const lostHeadField = document.getElementById('lost-head-field');
const lostHeadCheckbox = document.getElementById('lost-head');
const roundHeadField = document.getElementById('round-head-field');
const roundHeadCheckbox = document.getElementById('round-head');
const wrenchField = document.getElementById('wrench-field');
const wrenchSelect = document.getElementById('wrench');
const partialThreadField = document.getElementById('partial-thread-field');
const partialThreadSwitch = document.getElementById('partial-thread');
const dimensionsInput = document.getElementById('dimensions');
const usageFields = document.getElementById('usage-fields');
const driveFields = document.getElementById('drive-fields');
const driveTypeSelect = document.getElementById('drive-type');
const driveSizeSelect = document.getElementById('drive-size');
const errorMessage = document.getElementById('error-message');
const previewStatus = document.getElementById('preview-status');
const preview = document.getElementById('preview');
const downloadButton = document.getElementById('download');
const copyForBoxesButton = document.getElementById('copy-for-boxes');
const copyPageUrlButton = document.getElementById('copy-page-url');
const copyButtons = [copyForBoxesButton, copyPageUrlButton];

function translateStaticTexts() {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = textFor(element.dataset.i18n);
  }
}

function populateLanguages() {
  languageSelect.replaceChildren(...languages.map((code) => new Option(code.toUpperCase(), code)));
  languageSelect.value = language;
}

function repopulateKeepingChoice(select, populate) {
  const chosenValue = select.value;
  populate();
  select.value = chosenValue;
}

function toTranslatedOption(prefix) {
  return ({ key }) => new Option(textFor(`${prefix}.${key}`), key);
}

function alphabeticallyByName(first, second) {
  return first.text.localeCompare(second.text, language);
}

function populateHardwareTypes() {
  const options = hardwareTypes.map(toTranslatedOption('hardware'));
  hardwareTypeSelect.replaceChildren(...options.sort(alphabeticallyByName));
}

function showLostHeadCheckboxOnlyForHardwareWithLostHead() {
  lostHeadField.hidden = !findHardwareType(hardwareTypeSelect.value).hasLostHead;
  if (lostHeadField.hidden) {
    lostHeadCheckbox.checked = false;
  }
}

function readLostHeadIfShown() {
  return !lostHeadField.hidden && lostHeadCheckbox.checked;
}

function showRoundHeadCheckboxOnlyForHardwareWithRoundHead() {
  roundHeadField.hidden = !findHardwareType(hardwareTypeSelect.value).hasRoundHead;
  if (roundHeadField.hidden) {
    roundHeadCheckbox.checked = false;
  }
}

function readRoundHeadIfShown() {
  return !roundHeadField.hidden && roundHeadCheckbox.checked;
}

function populateWrenchSizes() {
  const noWrench = new Option(textFor('wrench.none'), NO_WRENCH);
  wrenchSelect.replaceChildren(noWrench, ...wrenchSizes.map((size) => new Option(size, size)));
}

function showWrenchFieldOnlyForHardwareWithWrench() {
  wrenchField.hidden = !findHardwareType(hardwareTypeSelect.value).hasWrench;
  if (wrenchField.hidden) {
    wrenchSelect.value = NO_WRENCH;
  }
}

function readWrenchSizeIfShown() {
  return wrenchField.hidden ? NO_WRENCH : wrenchSelect.value;
}

function showPartialThreadSwitchOnlyForHardwareWithThreadLength() {
  const { usualThreadLength } = findHardwareType(hardwareTypeSelect.value);
  partialThreadField.hidden = usualThreadLength === undefined;
  if (!partialThreadField.hidden) {
    partialThreadSwitch.checked = usualThreadLength === PARTIAL_THREAD;
  }
}

function readThreadLengthIfShown() {
  if (partialThreadField.hidden) {
    return USUAL_THREAD_LENGTH;
  }
  return partialThreadSwitch.checked ? PARTIAL_THREAD : FULL_THREAD;
}

function toUsageCheckbox({ key }) {
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.value = key;
  const label = document.createElement('label');
  label.append(checkbox, ` ${textFor(`usage.${key}`)}`);
  return label;
}

function readTickedUsages() {
  return Array.from(usageFields.querySelectorAll('input:checked'), (checkbox) => checkbox.value);
}

function populateUsages() {
  const tickedUsages = readTickedUsages();
  usageFields.querySelectorAll('label').forEach((label) => label.remove());
  usageFields.append(...usageTypes.map(toUsageCheckbox));
  for (const checkbox of usageFields.querySelectorAll('input')) {
    checkbox.checked = tickedUsages.includes(checkbox.value);
  }
}

function populateDriveTypes() {
  const noDrive = new Option(textFor('drive.none'), NO_DRIVE);
  driveTypeSelect.replaceChildren(noDrive, ...driveTypes.map(toTranslatedOption('drive')));
}

function sizesOfChosenDriveType() {
  if (driveTypeSelect.value === NO_DRIVE) {
    return [];
  }
  const driveType = findDriveType(driveTypeSelect.value);
  if (!driveType) {
    throw new Error(`Unknown drive type in the form: ${driveTypeSelect.value}`);
  }
  return driveType.sizes;
}

function populateDriveSizes() {
  driveSizeSelect.replaceChildren(...sizesOfChosenDriveType().map((size) => new Option(size, size)));
}

function showDriveFieldsOnlyForHardwareWithDrive() {
  driveFields.hidden = !findHardwareType(hardwareTypeSelect.value).hasDrive;
}

function readDriveTypeIfShown() {
  return driveFields.hidden ? NO_DRIVE : driveTypeSelect.value;
}

function readFormFields() {
  return {
    width: widthInput.value,
    height: heightInput.value,
    hardwareType: hardwareTypeSelect.value,
    driveType: readDriveTypeIfShown(),
    driveSize: driveSizeSelect.value,
    threadLength: readThreadLengthIfShown(),
    wrenchSize: readWrenchSizeIfShown(),
    lostHead: readLostHeadIfShown(),
    roundHead: readRoundHeadIfShown(),
    dimensions: dimensionsInput.value,
    hasFrame: hasFrameCheckbox.checked,
    usages: readTickedUsages(),
  };
}

let engravingFont = null;
let hasFontLoadingFailed = false;
let previewedLabel = null;
let copyConfirmationTimer = null;

function buildImageUrl(formFields) {
  const url = new URL(location.href);
  url.search = `mode=image&${buildLabelFieldsQuery(formFields)}`;
  return url.href;
}

function resetCopyButtonTexts() {
  clearTimeout(copyConfirmationTimer);
  for (const button of copyButtons) {
    button.textContent = textFor(button.dataset.i18n);
  }
}

function setCopyButtonsDisabled(isDisabled) {
  for (const button of copyButtons) {
    button.disabled = isDisabled;
  }
}

function rememberPreviewedLabel(label) {
  previewedLabel = label;
  downloadButton.disabled = false;
  setCopyButtonsDisabled(false);
}

function forgetPreviewedLabel() {
  previewedLabel = null;
  downloadButton.disabled = true;
  setCopyButtonsDisabled(true);
  resetCopyButtonTexts();
}

function updateText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function showMessages({ error = '', status = '' }) {
  updateText(errorMessage, error);
  updateText(previewStatus, status);
}

function smallDetailsWarningFor(spec) {
  return hasDetailsTooSmallToEngrave(spec, engravingFont) ? textFor('notice.smallDetails') : '';
}

function drawnLabelOf(spec, formFields) {
  return {
    svg: renderLabel(spec, engravingFont),
    fileName: buildFileName(spec, language),
    imageUrl: buildImageUrl(formFields),
    pageUrl: buildPageUrl(location.href, formFields),
  };
}

function previewLabel(spec, formFields) {
  rememberPreviewedLabel(drawnLabelOf(spec, formFields));
  preview.innerHTML = previewedLabel.svg;
  preview.classList.remove('is-outdated');
  showMessages({ status: smallDetailsWarningFor(spec) });
}

function clearPreview() {
  forgetPreviewedLabel();
  preview.replaceChildren();
}

function explainInvalidField(error) {
  forgetPreviewedLabel();
  preview.classList.add('is-outdated');
  showMessages({ error: describeLabelSpecError(language, error) });
}

function explainUnexpectedError(error) {
  clearPreview();
  showMessages({ error: textFor('notice.unexpectedError') });
  throw error;
}

const PAGE_URL_UPDATE_DELAY_MS = 250;
let pageUrlUpdateTimer = null;
let isOpeningUrlRejected = false;

function rememberLabelInPageUrl(formFields) {
  if (isOpeningUrlRejected) {
    return;
  }
  clearTimeout(pageUrlUpdateTimer);
  pageUrlUpdateTimer = setTimeout(() => history.replaceState(null, '', buildPageUrl(location.href, formFields)), PAGE_URL_UPDATE_DELAY_MS);
}

function refreshPreviewOfEditedForm() {
  isOpeningUrlRejected = false;
  refreshPreview();
}

function refreshPreview() {
  try {
    const formFields = readFormFields();
    rememberLabelInPageUrl(formFields);
    previewLabel(readLabelSpec(formFields, engravingFont), formFields);
  } catch (error) {
    if (error instanceof LabelSpecError) {
      explainInvalidField(error);
    } else {
      explainUnexpectedError(error);
    }
  }
}

function downloadPreviewedLabel() {
  downloadSvg(previewedLabel.svg, previewedLabel.fileName);
}

const COPY_CONFIRMATION_DURATION_MS = 2000;

function showCopyConfirmationOn(button) {
  resetCopyButtonTexts();
  button.textContent = textFor('ui.urlCopied');
  copyConfirmationTimer = setTimeout(resetCopyButtonTexts, COPY_CONFIRMATION_DURATION_MS);
}

function explainCopyFailure(error) {
  showMessages({ error: textFor('notice.copyFailure') });
  throw error;
}

async function copyToClipboard(text, button) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    explainCopyFailure(error);
  }
  showCopyConfirmationOn(button);
}

function copyImageUrlForBoxes() {
  return copyToClipboard(previewedLabel.imageUrl, copyForBoxesButton);
}

function copyPageUrl() {
  return copyToClipboard(previewedLabel.pageUrl, copyPageUrlButton);
}

function fillFormWith(fields) {
  widthInput.value = fields.width;
  heightInput.value = fields.height;
  hasFrameCheckbox.checked = fields.hasFrame;
  dimensionsInput.value = fields.dimensions;
  hardwareTypeSelect.value = fields.hardwareType;
  showDriveFieldsOnlyForHardwareWithDrive();
  showPartialThreadSwitchOnlyForHardwareWithThreadLength();
  showWrenchFieldOnlyForHardwareWithWrench();
  showLostHeadCheckboxOnlyForHardwareWithLostHead();
  showRoundHeadCheckboxOnlyForHardwareWithRoundHead();
  driveTypeSelect.value = fields.driveType;
  populateDriveSizes();
  driveSizeSelect.value = fields.driveSize;
  if (fields.threadLength !== USUAL_THREAD_LENGTH) {
    partialThreadSwitch.checked = fields.threadLength === PARTIAL_THREAD;
  }
  wrenchSelect.value = fields.wrenchSize;
  lostHeadCheckbox.checked = fields.lostHead;
  roundHeadCheckbox.checked = fields.roundHead;
  for (const checkbox of usageFields.querySelectorAll('input')) {
    checkbox.checked = fields.usages.includes(checkbox.value);
  }
}

function fillFormFromPageUrl() {
  if (location.search === '') {
    return null;
  }
  try {
    const fields = readLabelFieldsFromQuery(location.search);
    readLabelSpec(fields, engravingFont);
    fillFormWith(fields);
    return null;
  } catch (error) {
    if (error instanceof LabelSpecError) {
      return error;
    }
    throw error;
  }
}

function startPreviewingWith(font) {
  engravingFont = font;
  const pageUrlError = fillFormFromPageUrl();
  isOpeningUrlRejected = pageUrlError !== null;
  form.addEventListener('input', refreshPreviewOfEditedForm);
  refreshPreview();
  if (pageUrlError) {
    showMessages({ error: describeLabelSpecError(language, pageUrlError) });
  }
}

function explainFontLoadingFailure(error) {
  hasFontLoadingFailed = true;
  showFontLoadingState();
  throw error;
}

function showFontLoadingState() {
  if (hasFontLoadingFailed) {
    showMessages({ error: textFor('notice.fontLoadingFailure') });
  } else {
    showMessages({ status: textFor('notice.fontLoading') });
  }
}

function refreshMessagesAndPreview() {
  if (engravingFont) {
    refreshPreview();
  } else {
    showFontLoadingState();
  }
}

function populateChoices() {
  repopulateKeepingChoice(hardwareTypeSelect, populateHardwareTypes);
  populateUsages();
  repopulateKeepingChoice(driveTypeSelect, populateDriveTypes);
  repopulateKeepingChoice(wrenchSelect, populateWrenchSizes);
}

function changeLanguage() {
  language = languageSelect.value;
  translateStaticTexts();
  populateChoices();
  refreshMessagesAndPreview();
  storeLanguage(localStorage, language);
}

populateLanguages();
translateStaticTexts();
populateChoices();
hardwareTypeSelect.value = DEFAULT_HARDWARE_TYPE;
populateDriveSizes();
showDriveFieldsOnlyForHardwareWithDrive();
showPartialThreadSwitchOnlyForHardwareWithThreadLength();
showWrenchFieldOnlyForHardwareWithWrench();
showLostHeadCheckboxOnlyForHardwareWithLostHead();
showRoundHeadCheckboxOnlyForHardwareWithRoundHead();
showFontLoadingState();
languageSelect.addEventListener('input', changeLanguage);
hardwareTypeSelect.addEventListener('input', showDriveFieldsOnlyForHardwareWithDrive);
hardwareTypeSelect.addEventListener('input', showPartialThreadSwitchOnlyForHardwareWithThreadLength);
hardwareTypeSelect.addEventListener('input', showWrenchFieldOnlyForHardwareWithWrench);
hardwareTypeSelect.addEventListener('input', showLostHeadCheckboxOnlyForHardwareWithLostHead);
hardwareTypeSelect.addEventListener('input', showRoundHeadCheckboxOnlyForHardwareWithRoundHead);
driveTypeSelect.addEventListener('input', populateDriveSizes);
downloadButton.addEventListener('click', downloadPreviewedLabel);
copyForBoxesButton.addEventListener('click', copyImageUrlForBoxes);
copyPageUrlButton.addEventListener('click', copyPageUrl);
loadEngravingFont().then(startPreviewingWith, explainFontLoadingFailure);
