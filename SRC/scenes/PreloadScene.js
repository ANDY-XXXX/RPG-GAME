import { TILE, GAME_HEIGHT, PLAYER_SIZE } from "../config/constants.js";

export class PreloadScene extends Phaser.Scene {
    constructor() {
        super("PreloadScene");
    }

	loadSvgs(folder, files, size) {
        Object.entries(files).forEach(([key, file]) => {
            this.load.svg(key, `ASSETS/${folder}/${file}`, size);
        });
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
        // const size = { width: TILE, height: TILE };
        const tiles = {
            "grass-start":	        "terrain_grass_block_top_left.svg",
            "grass-middle":			"terrain_grass_block_top.svg",
            "grass-end":          	"terrain_grass_block_top_right.svg",
            "grass-bottom":       	"terrain_grass_block_center.svg",
            "grass-bottom-left":  	"terrain_grass_block_left.svg",
            "grass-bottom-right": 	"terrain_grass_block_right.svg",
            "spikes":             	"spikes.svg",
			"lava-top-low":		  	"lava_top_low.svg",
			"lava-top":		  		"lava_top.svg",
			"lava":				  	"lava.svg",
        };
        // Object.entries(tiles).forEach(([key, file]) => {
        //     this.load.svg(key, `ASSETS/Tiles/${file}`, size);
        // });


		const playerSprites = {
			"player-purple":			"character_purple_front.svg",
			"player-purple-walk-a":		"character_purple_walk_a.svg",
			"player-purple-walk-b":		"character_purple_walk_b.svg",
			"player-purple-jump":		"character_purple_jump.svg",
			"player-purple-hit":		"character_purple_hit.svg",
			"player-purple-idle":		"character_purple_idle.svg",
			"player-purple-duck":		"character_purple_duck.svg",
		};

		const enemies = {
			"bee-a":					"bee_a.svg",
			"bee-b":					"bee_b.svg",
			"bee-rest":					"bee_rest.svg",
			"snail-walk-a":				"snail_walk_a.svg",
			"snail-walk-b":				"snail_walk_b.svg",
			"snail-shell":				"snail_shell.svg"
		}

		this.loadSvgs("Tiles", tiles, { width: TILE, height: TILE });
        this.loadSvgs("Characters", playerSprites, { width: PLAYER_SIZE, height: PLAYER_SIZE });

    }

    create() {
		this.createAnimations();
		this.scene.start("MenuScene");
	}

	createAnimations() {
    const anims = [
        { key: 'player-idle', frames: ['player-purple-idle'],                                frameRate: 4,  repeat: -1 },
        { key: 'player-walk', frames: ['player-purple-walk-a', 'player-purple-walk-b'],      frameRate: 8,  repeat: -1 },
        { key: 'player-jump', frames: ['player-purple-jump'],                                frameRate: 1,  repeat: 0  },
        { key: 'player-duck', frames: ['player-purple-duck'],                                frameRate: 1,  repeat: 0  },
        { key: 'player-hit',  frames: ['player-purple-hit'],                                 frameRate: 1,  repeat: 0  },
    ];

    anims.forEach(({ key, frames, frameRate, repeat }) => {
        if (this.anims.exists(key)) return;          // no duplicar si recargas la escena
        this.anims.create({
            key,
            frames: frames.map(k => ({ key: k })),
            frameRate,
            repeat
        });
    });
}
}