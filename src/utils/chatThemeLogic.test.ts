import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAT_TEMPLATE_STYLE_GROUPS,
  CHAT_THREAD_TEMPLATES,
  getChatThreadTemplate,
  getChatThreadTemplatesByCategory,
} from './chatThemeLogic';

test('chatThemeLogic includes classic, modern, and transparent live templates', () => {
  const ids = CHAT_THREAD_TEMPLATES.map((t) => t.id);
  assert.ok(ids.includes('classic_clean'));
  assert.ok(ids.includes('aurora_glass'));
  assert.ok(ids.includes('transparent_crystal'));

  const transparent = getChatThreadTemplate('transparent_crystal');
  assert.equal(transparent.styleCategory, 'transparent');
  assert.ok(transparent.feedSurfaceClass.includes('backdrop-blur'));

  assert.equal(getChatThreadTemplatesByCategory('classic').length, 1);
  assert.equal(getChatThreadTemplatesByCategory('transparent').length, 1);
  assert.ok(getChatThreadTemplatesByCategory('modern').length >= 1);
  assert.ok(CHAT_TEMPLATE_STYLE_GROUPS.some((g) => g.id === 'transparent'));
});
