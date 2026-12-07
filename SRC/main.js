import { CreateGameConfig } from "./config/GameConfig.js";
import { PreloadScene } from "./scenes/PreloadScene.js";
import { MenuScene } from "./scenes/MenuScene.js";
import { WorldScene } from "./scenes/WorldScene.js";

const config = CreateGameConfig([
    PreloadScene,
    MenuScene,
    WorldScene
]);

const game = new Phaser.Game(config);
window.rpgGame = game;