import { TILE, GAME_HEIGHT } from "../config/constants.js";

export class PreloadScene extends Phaser.Scene {
    constructor() {
        super("PreloadScene");
    }

    preload() {
        const { width, height } = this.scale;
        this.add.text(width / 2, height / 2, "Cargando...", {
            fontSize: "24px",
            color: "#ffffff"
        }).setOrigin(0.5);

        // ---- Fondos (los tuyos) ----
        // ---- Fondos: cuadrados de la mitad del alto (dos apilados llenan la pantalla) ----
		const bg = { width: GAME_HEIGHT / 2, height: GAME_HEIGHT / 2 };
		this.load.svg("cloud", "ASSETS/Backgrounds/background_clouds.svg", bg);
		this.load.svg("cloud-solid", "ASSETS/Backgrounds/background_solid_cloud.svg", bg);
		this.load.svg("trees", "ASSETS/Backgrounds/background_fade_trees.svg", bg);

        // ---- Terreno: se rasteriza al tamaño exacto de la celda (TILE x TILE) ----
        const size = { width: TILE, height: TILE };
        const tiles = {
            "grass-start":        "terrain_grass_block_top_left.svg",
            "grass-middle":       "terrain_grass_block_top.svg",
            "grass-end":          "terrain_grass_block_top_right.svg",
            "grass-bottom":       "terrain_grass_block_center.svg",
            "grass-bottom-left":  "terrain_grass_block_left.svg",
            "grass-bottom-right": "terrain_grass_block_right.svg",
            "spikes":             "spikes.svg"
        };
        Object.entries(tiles).forEach(([key, file]) => {
            this.load.svg(key, `ASSETS/Tiles/${file}`, size);
        });
    }

    create() {
        this.scene.start("MenuScene");
    }
}