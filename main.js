import '../style.css';
import { Game } from './game.js';
import { UI } from './ui.js';

const ui = new UI();
new Game(ui);
