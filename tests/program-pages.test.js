import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { programDetails } from '../src/data/programDetails.js';

test('all six program pages render the matching application after their description', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  try {
    const { default: Detail } = await server.ssrLoadModule('/src/pages/ProgramDetail.jsx');
    for (const program of programDetails) {
      const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [`/programs/${program.slug}?rates=standard`] }, createElement(Routes, null, createElement(Route, { path:'/programs/:slug', element:createElement(Detail) }))));
      assert.ok(html.includes('program-detail-intro'), program.slug);
      assert.ok(!html.includes('training-faq'),program.slug);
      assert.ok(html.includes('member-discount-notice'),program.slug);
      if(['individual-training','one-on-one-mentorship'].includes(program.slug)) {
        assert.ok(html.includes('program-session-rates'));assert.ok(html.includes('$60.00'));assert.ok(html.includes('$75.00'));assert.ok(html.includes('Non-members'));
      }
      assert.ok(html.includes('<form'), `${program.slug}: application must render`);
      if (program.slug.includes('group-training')) {
        assert.ok(html.includes('training-group-guidance'));
        assert.ok(html.includes('name="frequency"'),program.slug);
        assert.ok(html.includes('Choose 1 session'));
        assert.ok(html.includes('Choose 2 sessions'));
        assert.ok(html.includes('NON-MEMBER RATE'));
        assert.ok(!html.includes('Become an ITABEES Founding Member'));
        assert.ok(html.includes('membership-offer'));
      }
      if (program.slug === 'camps-and-clinics') assert.ok(html.includes('Upcoming session details will be posted'));
      if (program.slug === 'international-experiences') assert.ok(html.includes('Join the Interest List'));
    }
  } finally { await server.close(); }
});

