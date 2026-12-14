import { CreateGameConfig }   from "./config/GameConfig.js";
import { PreloadScene }       from "./scenes/PreloadScene.js";
import { MenuScene }          from "./scenes/MenuScene.js";
import { WorldScene }         from "./scenes/WorldScene.js";
import { LevelCompleteScene } from "./scenes/LevelCompleteScene.js";

const config = CreateGameConfig([
    PreloadScene,          // 1º: carga assets + animaciones
    MenuScene,             // 2º: menú principal
    WorldScene,            // 3º: gameplay (reutilizable)
    LevelCompleteScene     // 4º: resumen entre niveles
]);

const game = new Phaser.Game(config);
window.rpgGame = game;