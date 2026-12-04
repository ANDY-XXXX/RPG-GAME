export class WorldScene extends Phaser.Scene{
	constructor() {
		super("WorldScene");
	}
	preload() {
		// Declaramos constantes pero el size de los svg
		const {width, height} = this.scale;
		const widthSvg = width * .1;

		// Precargamos los svg
		this.load.svg("sky-solid", "../ASSETS/Backgrounds/background_solid_sky.svg", { width: widthSvg, height: widthSvg });
		this.load.svg("sky-cloud", "../ASSETS/Backgrounds/background_clouds.svg", { width: widthSvg, height: widthSvg });
	}
	create() {
		// Declaramos las contantes del canvas actual
		const { width , height } = this.scale;
		var x = width * .05;
		var row = 2 * x;
		var column = 2 * x;
		const box = 2 *x;

		this.add.rectangle(width / 2, height / 2, width, height, 0xffb3c1);
		this.add.image( row-x, column, 'sky-solid');
		row = row+box;
		this.add.image( row-x, column, 'sky-cloud');
		row = row+box;
		this.add.image( row-x, column, 'sky-cloud');
		row = row+box;
		this.add.image( row-x, column, 'sky-cloud');
		row = row+box;
		this.add.image( row-x, column, 'sky-cloud');
		row = row+box;
		this.add.image( row-x, column, 'sky-cloud');

		for()
	}
}