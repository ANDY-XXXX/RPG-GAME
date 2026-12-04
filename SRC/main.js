import { CreateGameConfig } from "./config/GameConfig.js";
import { MenuScene } from "./scenes/MenuScene.js";
import { WorldScene } from "./scenes/WorldScene.js";

// Cargamos las esenas del juegos
const config = CreateGameConfig([
	MenuScene,
	WorldScene
]);

const game = new Phaser.Game(config);
window.rpgGame = game;

// alert("¡Hola! JavaScript funciona.");
