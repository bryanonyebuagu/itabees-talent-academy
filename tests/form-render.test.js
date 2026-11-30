import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { initialApplication } from '../src/data/applicationForms.js';

test('all five program forms share the required player/parent structure and show only relevant questions', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  try {
    const { default: Wizard, ProgramFields } = await server.ssrLoadModule('/src/components/RegistrationWizard.jsx');
    const types = ['supplemental-training','private-training','mentorship','camps-clinics','international-experiences','financial-assistance'];
    for (const type of types) {
      const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Wizard, { initialType:type })));
      for (const field of ['playerFirstName','playerLastName','birthDate','gender','club','playingLevel','positions','goals','existingParticipant','comments']) assert.ok(html.includes(`name="${field}"`), `${type}: ${field}`);
      assert.ok(!html.includes('School name')); assert.ok(!html.includes('Soccer Background'));
      const details = renderToStaticMarkup(createElement(ProgramFields, { type, values:initialApplication, update:() => () => {} }));
      assert.equal(html.includes('name="financialAssistance"'), ['supplemental-training','camps-clinics','international-experiences'].includes(type));
      assert.equal(details.includes('name="jerseySize"'),false);
      assert.equal(details.includes('name="financialAssistance"'),false);
      assert.equal(html.includes('name="jerseySize"'), ['supplemental-training','camps-clinics','international-experiences'].includes(type));
      assert.equal(details.includes('name="trainingFocus"'), type==='private-training');
      assert.equal(details.includes('name="mentorshipFocus"'), type==='mentorship');
      assert.equal(details.includes('name="campId"'), type==='camps-clinics');
      assert.equal(details.includes('name="trip"'), type==='international-experiences');
      assert.equal(html.includes('name="financialNeed"'), type==='financial-assistance');
      assert.ok(html.includes('aria-valuemax="3"'));
    }
    const { default: Register } = await server.ssrLoadModule('/src/pages/Register.jsx');
    const listing = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Register)));
    assert.equal((listing.match(/href="\/apply\/private-training"/g) || []).length, 1);
    assert.equal((listing.match(/href="\/apply\/mentorship\?program=player-mentorship"/g) || []).length, 1);
    assert.ok(!listing.includes('sibling-offer-card'));
    assert.ok(!listing.includes('Do you need financial assistance?'));
    assert.ok(listing.includes('Register one child and get $10 off registration for your next child.'));
    assert.ok(listing.includes('Members and non-members'));
  } finally { await server.close(); }
});
