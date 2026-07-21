<?php // phpcs:disable WordPress.Files.FileName.InvalidClassFileName -- Main plugin file contains the bootstrap class.
/**
 * Plugin Name: Wira Templates
 * Plugin URI: https://wiratheme.com/template-library/
 * Description: Wira Templates is a collection of powerful, carefully designed website templates for WordPress.
 * Version:     1.0.5
 * Requires at least: 5.9
 * Requires PHP: 7.4
 * Author:      Wiratheme
 * Author URI:  https://profiles.wordpress.org/kahfimaarif/
 * Text Domain: wira-templates
 * License:     GPLv3
 * License URI: https://www.gnu.org/licenses/gpl-3.0.html
 *
 * @package Wira Templates
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'Wirat_Templates_Plugin' ) ) {
	/**
	 * Main Function Class
	 */
	class Wirat_Templates_Plugin {
		const SLUG        = 'wira-templates';
		const PARENT_SLUG = 'wira-templates';

		/**
		 * Constructor.
		 *
		 * Defines plugin constants, loads dependencies, and registers hooks.
		 */
		public function __construct() {
			$this->define_constants();
			$this->includes();
			add_filter( 'wirat_template_importer_enable_auto_install_required_plugins', '__return_true' );

			add_action( 'admin_menu', array( $this, 'register_admin_menu' ) );
			add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
			add_action(
				'admin_menu',
				array( $this, 'register_documentation_submenu' ),
				999
			);

		}

		/**
		 * Defines plugin constants.
		 *
		 * @return void
		 */
		private function define_constants() {
			$header  = get_file_data( __FILE__, array( 'Version' => 'Version' ), 'plugin' );
			$version = ! empty( $header['Version'] ) ? $header['Version'] : '1.0.0';

			if ( ! defined( 'WIRAT_VERSION' ) ) {
				define( 'WIRAT_VERSION', $version );
			}
			if ( ! defined( 'WIRAT_PATH' ) ) {
				define( 'WIRAT_PATH', plugin_dir_path( __FILE__ ) );
			}
			if ( ! defined( 'WIRAT_URL' ) ) {
				define( 'WIRAT_URL', plugin_dir_url( __FILE__ ) );
			}
		}

		/**
		 * Includes required plugin files.
		 *
		 * @return void
		 */
		private function includes() {
			require_once WIRAT_PATH . 'inc/modul/template-importer/class-wira-template-importer-loader.php';
		}

		/**
		 * Registers admin menu pages for the plugin.
		 *
		 * @return void
		 */
		public function register_admin_menu() {
			$capability = 'manage_options';

			if ( $this->is_wira_theme_active() ) {
				add_menu_page(
					__( 'Wira Theme', 'wira-templates' ),
					__( 'Wira Theme', 'wira-templates' ),
					$capability,
					self::PARENT_SLUG,
					array( $this, 'render_admin_app_page' ),
					$this->get_menu_icon(),
					51
				);

				add_submenu_page(
					self::PARENT_SLUG,
					__( 'Dashboard', 'wira-templates' ),
					__( 'Dashboard', 'wira-templates' ),
					$capability,
					self::PARENT_SLUG,
					array( $this, 'render_admin_app_page' )
				);

				add_submenu_page(
					self::PARENT_SLUG,
					__( 'Starter Templates', 'wira-templates' ),
					__( 'Starter Templates', 'wira-templates' ),
					$capability,
					self::PARENT_SLUG . '&path=starter-template',
					array( $this, 'render_admin_app_page' )
				);

			} else {
				add_menu_page(
					__( 'Wira Templates', 'wira-templates' ),
					__( 'Wira Templates', 'wira-templates' ),
					$capability,
					self::SLUG,
					array( $this, 'render_admin_app_page' ),
					$this->get_menu_icon(),
					51
				);

				add_submenu_page(
					self::SLUG,
					__( 'Starter Templates', 'wira-templates' ),
					__( 'Starter Templates', 'wira-templates' ),
					$capability,
					self::SLUG . '&path=starter-template',
					array( $this, 'render_admin_app_page' )
				);

				remove_submenu_page( self::SLUG, self::SLUG );
			}
		}

		/**
		 * Register documentation submenu.
		 *
		 * @return void
		 */
		public function register_documentation_submenu() {

			global $submenu;

			$submenu[ self::PARENT_SLUG ][] = array(
				__( 'Documentation <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wira-link-arrow"><path d="M7 17L17 7"></path><path d="M7 7h10v10"></path></svg>', 'wira-templates' ),
				'manage_options',
				'https://doc.wiratheme.com/'
			);
		}

		/**
		 * Renders the admin app container markup.
		 *
		 * @return void
		 */
		public function render_admin_app_page() {
			$page          = $this->get_current_page_slug();
			$is_wira_theme = $this->is_wira_theme_active();
			$path          = isset( $_GET['path'] ) ? sanitize_key( wp_unslash( $_GET['path'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			if ( empty( $path ) ) {
				$path = ( $is_wira_theme && self::PARENT_SLUG === $page ) ? 'dashboard' : 'starter-template';
			}

			echo '<div class="wrap"><div id="wira-admin-app" data-path="' . esc_attr( $path ) . '"></div></div>';
		}

		/**
		 * Enqueues admin assets for the plugin pages.
		 *
		 * @param string $hook_suffix Admin page hook suffix.
		 * @return void
		 */
		public function enqueue_admin_assets( $hook_suffix ) {
			$page          = isset( $_GET['page'] ) ? sanitize_key( wp_unslash( $_GET['page'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			$is_wira_theme = $this->is_wira_theme_active();
			if ( self::SLUG !== $page && ( ! $is_wira_theme || self::PARENT_SLUG !== $page ) ) {
				return;
			}

			$path = isset( $_GET['path'] ) ? sanitize_key( wp_unslash( $_GET['path'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			if ( empty( $path ) ) {
				$path = ( $is_wira_theme && self::PARENT_SLUG === $page ) ? 'dashboard' : 'starter-template';
			}

			$version   = defined( 'WIRAT_VERSION' ) ? (string) WIRAT_VERSION : '1.0.0';
			$base_page = ( self::PARENT_SLUG === $page ) ? self::PARENT_SLUG : self::SLUG;

			$wirat_theme = function_exists( 'wp_get_theme' ) ? wp_get_theme( 'wira' ) : null;
			if ( $wirat_theme && method_exists( $wirat_theme, 'exists' ) && ! $wirat_theme->exists() ) {
				$wirat_theme = wp_get_theme();
			}

			$wirat_theme_name        = ( $wirat_theme && method_exists( $wirat_theme, 'get' ) ) ? (string) $wirat_theme->get( 'Name' ) : '';
			$wirat_theme_version     = ( $wirat_theme && method_exists( $wirat_theme, 'get' ) ) ? (string) $wirat_theme->get( 'Version' ) : '';
			$wirat_theme_description = ( $wirat_theme && method_exists( $wirat_theme, 'get' ) ) ? (string) $wirat_theme->get( 'Description' ) : '';
			$active_theme_slug       = function_exists( 'get_stylesheet' ) ? sanitize_key( (string) get_stylesheet() ) : '';
			$active_template_slug    = function_exists( 'get_template' ) ? sanitize_key( (string) get_template() ) : '';
			$active_theme            = function_exists( 'wp_get_theme' ) ? wp_get_theme() : null;
			$active_theme_name       = ( $active_theme && method_exists( $active_theme, 'get' ) ) ? (string) $active_theme->get( 'Name' ) : '';
			$target_wira_theme_slug  = apply_filters( 'wirat_full_import_target_theme_slug', 'wira' );
			$target_wira_theme_slug  = sanitize_key( (string) $target_wira_theme_slug );
			$target_wira_theme       = function_exists( 'wp_get_theme' ) ? wp_get_theme( $target_wira_theme_slug ) : null;
			$target_wira_installed   = $target_wira_theme && method_exists( $target_wira_theme, 'exists' ) && $target_wira_theme->exists();
			$target_wira_active      = $target_wira_theme_slug && ( $active_theme_slug === $target_wira_theme_slug || $active_template_slug === $target_wira_theme_slug );
			$can_prepare_wira_theme  = current_user_can( 'switch_themes' ) && ( $target_wira_installed || current_user_can( 'install_themes' ) );
			$wira_import_theme_slugs = apply_filters(
				'wirat_full_import_wira_theme_slugs',
				array( 'wira-business', 'broilda' )
			);
			$wira_import_theme_slugs = is_array( $wira_import_theme_slugs ) ? array_map( 'sanitize_key', $wira_import_theme_slugs ) : array();
			$is_wira_import_theme    = in_array( $active_theme_slug, $wira_import_theme_slugs, true ) || in_array( $active_template_slug, $wira_import_theme_slugs, true );

			wp_enqueue_style(
				'wira-admin',
				trailingslashit( WIRAT_URL ) . 'assets/css/admin-style.css',
				array(),
				$version
			);

			wp_enqueue_script(
				'wira-admin-app',
				trailingslashit( WIRAT_URL ) . 'assets/js/admin-app.js',
				array( 'wp-element' ),
				$version,
				true
			);

			wp_add_inline_script(
				'wira-admin-app',
				"window.addEventListener('load', function () {
					document.querySelectorAll('#adminmenu a').forEach(function(el) {
						if (el.href && el.href.includes('doc.wiratheme.com')) {
							el.target = '_blank';
							el.rel = 'noopener noreferrer';
						}
					});
				});",
				'after'
			);

			wp_localize_script(
				'wira-admin-app',
				'WiratElementorKitAdmin',
				array(
					'path'                               => $path,
					'adminPageSlug'                      => $base_page,
					'templateKitUrl'                     => admin_url( 'admin.php?page=' . $base_page . '&path=starter-template' ),
					'templateImporterUrl'                => admin_url( 'admin.php?page=' . $base_page . '&path=starter-template' ),
					'dashboardUrl'                       => $is_wira_theme ? admin_url( 'admin.php?page=' . $base_page . '&path=dashboard' ) : '',
					'logoUrl'                            => trailingslashit( WIRAT_URL ) . 'assets/img/wira-templates.png',
					'logoWidth'                          => 140,
					'pluginName'                         => __( 'Wira Templates', 'wira-templates' ),
					'pluginVersion'                      => $version,
					'themeName'                          => $wirat_theme_name,
					'themeVersion'                       => $wirat_theme_version,
					'themeDescription'                   => $wirat_theme_description,
					'activeThemeSlug'                    => $active_theme_slug,
					'activeTemplateSlug'                 => $active_template_slug,
					'activeThemeName'                    => $active_theme_name,
					'wiraThemeActiveForFullImport'       => $is_wira_import_theme,
					'targetWiraThemeSlug'                => $target_wira_theme_slug,
					'targetWiraThemeActive'              => $target_wira_active,
					'targetWiraThemeInstalled'           => $target_wira_installed,
					'canSwitchToWiraTheme'               => $can_prepare_wira_theme,
					'shouldSwitchToWiraThemeForFullImport' => $is_wira_import_theme && ! $target_wira_active,
					'hookSuffix'                         => $hook_suffix,
					'ajaxUrl'                            => admin_url( 'admin-ajax.php' ),
					'homeUrl'                            => home_url( '/' ),
					// Wirakit_* nonce names are reserved for premium extension compatibility.
					'templateKitNonce'                   => wp_create_nonce( 'Wirakit_template_importer' ),
					'templateImporterNonce'              => wp_create_nonce( 'Wirakit_template_importer' ),
					'extendedLicenseActive'              => function_exists( 'we_fs' ) && we_fs()->has_any_active_valid_license(),
					'templateImporterAutoInstallEnabled' => (bool) apply_filters( 'wirat_template_importer_enable_auto_install_required_plugins', false ) && current_user_can( 'install_plugins' ),
				)
			);
		}

		/**
		 * Gets the current admin page slug (from `$_GET['page']`).
		 *
		 * @return string
		 */
		private function get_current_page_slug() {
			return isset( $_GET['page'] ) ? sanitize_key( wp_unslash( $_GET['page'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		}

		/**
		 * Checks whether the active theme is Wira (or a known Wira variant).
		 *
		 * @return bool
		 */
		private function is_wira_theme_active() {
			$stylesheet = function_exists( 'get_stylesheet' ) ? (string) get_stylesheet() : '';
			$template   = function_exists( 'get_template' ) ? (string) get_template() : '';

			$known_slugs = apply_filters(
				'wirat_wira_theme_slugs',
				array( 'wira' )
			);

			$known_slugs = is_array( $known_slugs ) ? $known_slugs : array();
			$known_slugs = array_map(
				static function ( $value ) {
					return sanitize_key( (string) $value );
				},
				$known_slugs
			);

			if ( $stylesheet && in_array( sanitize_key( $stylesheet ), $known_slugs, true ) ) {
				return true;
			}
			if ( $template && in_array( sanitize_key( $template ), $known_slugs, true ) ) {
				return true;
			}

			return false;
		}

		/**
		 * Gets the admin menu icon.
		 *
		 * @return string URL to SVG icon or a Dashicons class.
		 */
		private function get_menu_icon() {
			if ( defined( 'WIRAT_URL' ) ) {
				return trailingslashit( WIRAT_URL ) . 'assets/img/wira-icon.svg';
			}

			return 'dashicons-layout';
		}
	}

	new Wirat_Templates_Plugin();
}

// phpcs:enable WordPress.Files.FileName.InvalidClassFileName
