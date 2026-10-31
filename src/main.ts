import { TITULO } from './titulo';

const app = document.querySelector<HTMLElement>('#app');
if (app) app.innerHTML = `<h1>${TITULO}</h1>`;
