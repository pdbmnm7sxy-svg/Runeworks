import { requestExpandedMode } from '@devvit/web/client';
document.querySelector('button').addEventListener('click', event => requestExpandedMode(event, 'game'));
