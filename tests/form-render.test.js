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
    const types = ['group-session','supplemental-training','private-training','mentorship','camps-clinics','financial-assistance'];
    for (const type of types) {
      const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Wizard, { initialType:type })));
      for (const field of ['playerFirstName','playerLastName','birthDate','gender','club','playingLevel','positions','goals','comments']) assert.ok(html.includes(`name="${field}"`), `${type}: ${field}`);
      assert.equal(html.includes('name="currentMember"'),['private-training','mentorship'].includes(type));
      assert.ok(!html.includes('School name')); assert.ok(!html.includes('Soccer Background'));
      const details = renderToStaticMarkup(createElement(ProgramFields, { type, values:initialApplication, update:() => () => {} }));
      assert.equal(html.includes('name="financialAssistance"'), ['group-session','supplemental-training','camps-clinics'].includes(type));
      assert.equal(details.includes('name="jerseySize"'),false);
      assert.equal(details.includes('name="financialAssistance"'),false);
      assert.equal(html.includes('name="jerseySize"'), ['group-session','supplemental-training','camps-clinics'].includes(type));
      assert.equal(details.includes('name="trainingFocus"'), type==='private-training');
      assert.equal(details.includes('name="mentorshipFocus"'), type==='mentorship');
      assert.equal(details.includes('name="campId"'), type==='camps-clinics');
      assert.equal(details.includes('name="trip"'), type==='international-experiences');
      assert.equal(html.includes('name="financialNeed"'), type==='financial-assistance');
      assert.ok(html.includes('aria-valuemax="3"'));
    }
    const { CHECKOUT_PROGRAMS } = await import('../src/data/checkoutPrograms.js');
    for (const [id, amounts] of [['recreational-one-day',['59.00','89.00']],['elite-one-day',['79.00','109.00']]]) {
      const program=CHECKOUT_PROGRAMS.find(item=>item.id===id);
      const frequency=renderToStaticMarkup(createElement(MemoryRouter,null,createElement(Wizard,{initialType:'supplemental-training',program})));
      assert.ok(frequency.includes('How many days per week would you like to train?'));
      for(const amount of amounts)assert.ok(frequency.includes(`$${amount}/month`));
    }
    const { default: Register } = await server.ssrLoadModule('/src/pages/Register.jsx');
    const listing = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Register)));
    assert.equal((listing.match(/href="\/apply\/private-training"/g) || []).length, 1);
    assert.equal((listing.match(/href="\/apply\/mentorship\?program=player-mentorship"/g) || []).length, 1);
    assert.equal((listing.match(/registration-program-grid training-rate-grid/g)||[]).length,2);
    assert.equal((listing.match(/nonmember-session-card/g)||[]).length,2);
    assert.ok(listing.indexOf('member-discount-notice') < listing.indexOf('training-rate-grid'));
    assert.ok(!listing.includes('membership-benefits-grid'));
    assert.equal((listing.match(/aria-label="Increase training days"/g)||[]).length,0);
    assert.ok(!listing.includes('Automatic monthly training'));
    assert.ok(listing.includes('$119.00 first payment'));
    assert.ok(listing.includes('Promotional Price until January 15, 2027'));
    assert.ok(listing.replace(/<[^>]+>/g,'').includes('Recreational Group Training'));
    assert.ok(!listing.includes('Recreational Supplemental Training'));
    assert.ok(!listing.includes('sibling-offer-card'));
    assert.ok(!listing.includes('Do you need financial assistance?'));
    assert.ok(listing.includes('Register one child and save $10 per month for each additional sibling in group training.'));
    assert.ok(listing.includes('Members (pending confirmation)'));
    const { default: Header } = await server.ssrLoadModule('/src/components/Header.jsx');
    const navigation = renderToStaticMarkup(createElement(MemoryRouter,null,createElement(Header)));
    assert.ok(navigation.includes('Already registered for a program,'));assert.ok(navigation.includes('Register for a program'));
    assert.ok(!navigation.includes('Register for training'));
    const { default: Checkout } = await server.ssrLoadModule('/src/pages/PaymentCheckout.jsx');
    const single = renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:['/checkout?program=recreational-single-session']},createElement(Checkout)));
    assert.ok(single.includes('$25.00'));assert.ok(!single.includes('Membership payment breakdown'));
    assert.ok(!single.includes('How many days per week'));assert.ok(single.includes('aria-valuemax="3"'));
    const { default: TravelForm } = await server.ssrLoadModule('/src/components/TravelInterestForm.jsx');
    const travel = renderToStaticMarkup(createElement(TravelForm, {}));
    for (const field of ['name','email','phone','age','city','state','playingLevel','experiences','travelWindows','guardianTravel','comments']) assert.ok(travel.includes(`name="${field}"`));
    assert.ok(!travel.includes('name="birthDate"'));
    assert.ok(!travel.includes('name="jerseySize"'));
    assert.ok(travel.includes('Join the Interest List'));
  } finally { await server.close(); }
});
