<?php
/**
 * Template Importer Module Loader.
 *
 * @package Wira Kit for Elementor
 * @since   1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'Wirat_Template_Importer_Loader' ) ) {

	/**
	 * Bootstraps Template Importer module.
	 */
	class Wirat_Template_Importer_Loader {

		/**
		 * Constructor.
		 */
		public function __construct() {

			if ( defined( 'WIRA_EXTENDED_VERSION' ) || class_exists( 'WiraExtend_Template_Importer' ) ) {
				if ( function_exists( 'we_fs' ) && we_fs()->has_any_active_valid_license() ) {
					return;
				}
			}

			require_once trailingslashit( WIRAT_PATH ) . 'inc/modul/template-importer/class-wira-template-importer.php';
			if ( class_exists( 'Wirat_Template_Importer' ) ) {
				new Wirat_Template_Importer();
				return;
			}
		}
	}

	new Wirat_Template_Importer_Loader();
}
