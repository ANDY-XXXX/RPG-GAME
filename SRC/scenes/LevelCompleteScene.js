export class LevelCompleteScene extends Phaser.Scene {
    constructor() {
        super("LevelCompleteScene");
    }

    init(data) {
		if (data.levelIndex !== undefined && data.levelIndex !== null) {
			this.levelIndex = data.levelIndex;
		} else {
			this.levelIndex = 0;
		}

		if (data.coins !== undefined && data.coins !== null) {
			this.coins = data.coins;
		} else {
			this.coins = 0;
		}

		if (data.isLastLevel !== undefined && data.isLastLevel !== null) {
			this.isLastLevel = data.isLastLevel;
		} else {
			this.isLastLevel = false;
		}
	}

    create() {
        const { width, height } = this.scale;

        // ---------- Overlay oscuro ----------
        this.add.rectangle(0, 0, width, height, 0x000000, 0.75).setOrigin(0);

        // ---------- Título ----------
        const title = this.isLastLevel ? "¡JUEGO COMPLETADO!" : "¡NIVEL COMPLETADO!";
        this.add.text(width / 2, height * 0.22, title, {
            fontFamily: "Arial",
            fontSize: "52px",
            fontStyle: "bold",
            color: "#ffd166",
            stroke: "#000",
            strokeThickness: 8,
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

        // ---------- Subtítulo: número de nivel ----------
        this.add.text(width / 2, height * 0.34, `Nivel ${this.levelIndex + 1}`, {
            fontFamily: "Arial",
            fontSize: "24px",
            color: "#d4dae7",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

        // ---------- Stats: monedas ----------
        const statY = height * 0.44;
        this.add.image(width / 2 - 50, statY, 'hud-coin').setScale(1.6);
        this.add.text(width / 2 - 20, statY, `× ${this.coins}`, {
            fontFamily: "Arial",
            fontSize: "30px",
            fontStyle: "bold",
            color: "#ffffff",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0, 0.5);

        // ---------- Botones ----------
        const btnY   = height * 0.65;
        const btnGap = 240;

        // REPETIR (siempre disponible)
        this.createButton(
            width / 2 - btnGap / 2,
            btnY,
            "REPETIR",
            () => this.scene.start("WorldScene", { levelIndex: this.levelIndex })
        );

        // SIGUIENTE o MENÚ según sea el último nivel
        if (this.isLastLevel) {
            this.createButton(
                width / 2 + btnGap / 2,
                btnY,
                "MENÚ",
                () => this.scene.start("MenuScene")
            );
        } else {
            this.createButton(
                width / 2 + btnGap / 2,
                btnY,
                "SIGUIENTE",
                () => this.scene.start("WorldScene", { levelIndex: this.levelIndex + 1 })
            );
        }

        // ---------- Atajos de teclado ----------
        this.input.keyboard.once("keydown-ENTER", () => {
            if (this.isLastLevel) this.scene.start("MenuScene");
            else                  this.scene.start("WorldScene", { levelIndex: this.levelIndex + 1 });
        });

        this.input.keyboard.once("keydown-R", () => {
            this.scene.start("WorldScene", { levelIndex: this.levelIndex });
        });
    }

    createButton(x, y, label, onClick) {
        const btn = this.add.text(x, y, label, {
            fontFamily: "Arial",
            fontSize: "26px",
            fontStyle: "bold",
            color: "#ffffff",
            backgroundColor: "#315b91",
            padding: { x: 22, y: 14 },
            resolution: window.devicePixelRatio || 2
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

        btn.on("pointerover", () => btn.setStyle({ backgroundColor: "#3b76bf" }));
        btn.on("pointerout",  () => btn.setStyle({ backgroundColor: "#315b91" }));
        btn.on("pointerdown", onClick);

        return btn;
    }
}