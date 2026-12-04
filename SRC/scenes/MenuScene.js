export class MenuScene extends Phaser.Scene{
	constructor(){
		super("MenuScene");
	}

	create(){
		// Optenemos en ancho y alto de la scala actual del canvas
		const {width, height} = this.scale;

		// Agregamos syle a la interfaz de menu / pausa
		this.add.rectangle(width / 2, height / 2, width, height, 0x0077b6);
		var y = height * .18;
		this.add.text(width / 2, y, "ANDY-GAME", {
			fontFamily: "Arial",
			fontSize: "30px",
			color: "#000000",
			fontStyle: "bold",
			resolution: window.devicePixelRatio || 2
		}).setOrigin(.5);
		y = height * .28;
		this.add.text(width / 2, y, "El juego esta en pausa", {
			fontSize: "18px",
			color: "#b9c8e8",
			resolution: window.devicePixelRatio || 2
		}).setOrigin(0.5);

		// Buttom ==================================
		const startButton = this.add.text(width / 2, height / 2, "INICIAR", {
			fontSize: "30px",
			color: "#b9c8e8",
			backgroundColor:"#315b91",
			padding:{ x:15, y:9},
			radioBorde: "50px",
			resolution: window.devicePixelRatio || 2
		}).setOrigin(.5).setInteractive({ useHandCursor: true });
		startButton.on("pointerover", () => startButton.setStyle({ backgroundColor: "#3b76bf" }));
		startButton.on("pointerout", () => startButton.setStyle({ backgroundColor: "#315b91" }));
		// Para tener respuesta tactil en movile 
		startButton.on("pointerdown", () => this.scene.start("WorldScene"));

		y = height * .7;
		this.add.text(width / 2, 410, "Pulsar ENTER", {
			fontSize: "15px",
			color: "#ffffff",
			resolution: window.devicePixelRatio || 2
		}).setOrigin(0.5);

		this.input.keyboard.once("keydown-ENTER", () => this.scene.start("WorldScene"));
	}
}