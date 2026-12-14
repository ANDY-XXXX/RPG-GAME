import { GAME_WIDTH, GAME_HEIGHT, GRAVITY } from "./constants.js";

export function CreateGameConfig(canvas){
	return {
		type: Phaser.AUTO,	/* Declaramos AUTO para asegurar que utilice WEBGL o CANVAS */
		parent: 'Game-Container', /* Donce cargara Phaser el canvas */

		// Dimenciones del Canvas
		width: GAME_WIDTH,
		height:	GAME_HEIGHT,
		pixelArt: false,

		// Auto escalado del CANVAS 
		scale: {
			mode: Phaser.Scale.FIT,
			autoCenter: Phaser.Scale.CENTER_BOTH
		},

		// Fisicas de movimiento y coliciones
		physics: {
			default: 'arcade',
			arcade: {
				// Gravedad del objeto
				gravity : { y : GRAVITY },
				// Solo para ver su hitbox 
				debug: false
			}
		},
		// Las ecenas se cargaran del main.js
		scene: canvas
	};
}