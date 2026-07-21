=== Wira Templates - Starter Sites Template Crafted by Real Designer ===
Contributors: kahfimaarif
Tags: elementor, templates, website templates, starter templates, site templates
Requires at least: 5.9
Tested up to: 7.0
Requires PHP: 7.4
Stable tag: 1.0.9
License: GPLv3
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Wira Templates is a collection of powerful, carefully designed website templates for WordPress.

== Description ==

Wira Templates is a powerful template library for WordPress built to help you launch beautiful websites faster with less setup and more control. Designed for creators, agencies, and site builders, it gives you access to a streamlined import experience, premium Elementor kits, and full site templates that are ready to use out of the box.

With One Click Full Site Import, you can import an entire website structure in minutes — including layout, design, CMS content, theme settings, and template data. This makes it easy to build a complete site without starting from scratch or manually configuring every page.

Wira Templates also includes Elementor Kits and Premium Template support, giving you a flexible foundation for fast website creation. Every full site template is carefully prepared with CMS content, including ACF/SCF field groups, custom fields, post types, and dynamic content structure so your site is not only visually consistent, but also ready for real content management.

For advanced sites, Wira Templates includes custom single post layouts and supporting template structures that are already adjusted for common content types. That means your blog posts, custom post types, and dynamic pages can look polished immediately after import, with less manual editing and fewer compatibility headaches.

Whether you’re building a business site, portfolio, landing page, or a content-heavy website, Wira Templates gives you a faster, cleaner, and more scalable way to launch.

Features

* One Click Full Site Import
* Elementor Kits Template Premium support
* Full Site Templates with complete CMS content
* ACF/SCF field groups and custom fields included
* Preconfigured post types and dynamic content structure
* Custom single post templates already adjusted
* Faster setup for agencies, freelancers, and site owners
* Clean, flexible templates ready for real-world WordPress projects

== Installation ==

1. Upload the plugin files to the `/wp-content/plugins/wira-templates` directory, or install the plugin through the WordPress Plugins screen.
2. Activate the plugin through the Plugins screen in WordPress.
3. Open **Wira Templates** from the WordPress admin menu.
4. Browse templates and import the kit you want.

== External services ==

This plugin connects to Wira Theme API endpoints to browse and import template kits.

Service provider: Wira Theme
Service URL (kits list): `https://api.wiratheme.com/wp-json/wira/v1/kits`
Service URL (kit detail): `https://api.wiratheme.com/wp-json/wira/v1/kits/{slug}`
Service URL (kit download): `https://api.wiratheme.com/wp-json/wira/v1/download/{slug}` (used through `download_endpoint` returned by kit detail response)

When requests are sent (full import):
* When the admin opens Template Kit > Full Import.
* When the admin clicks import for a full import kit.

When requests are sent:
* When the admin opens Template Kit > Browse Template Kits.
* When the admin clicks import for a remote template kit.

What is sent:
* The selected kit slug when requesting kit detail (`{slug}` endpoint).
* Standard HTTP request metadata sent by the WordPress/PHP environment.

What is received:
* Kits list response can include: `slug`, `name`, `demo`, `version`, `thumbnail`, `pricing_type`.
* Kit detail response can include: `slug`, `name`, `version`, `pricing_type`, `download_endpoint`.
* Download endpoint response returns the template kit ZIP for import processing.

Why this is sent:
* To retrieve template kit metadata, determine pricing/import availability, and download template kit ZIP files for import.

Third-party terms:
* `https://wiratheme.com/api-terms/`
* `https://wiratheme.com/terms-of-service/`
* `https://wiratheme.com/privacy-policy/`

== Changelog ==

= 1.0.9 =
* Add - Full Page & One Page Badge
* Add - Core Features Full Page checklist
* Fix - Wira Customizer Direct Link

= 1.0.8 =
* Improve - Template Badge
* Improve - Template Sort
* Improve - Install Button

= 1.0.7 =
* Add - New Badge

= 1.0.6 =
* Tweak - Sortable Full Site Template

= 1.0.5 =
* Add Filter For Core Features Templates

= 1.0.4 =
* Tweak - Responsive Dashboard

= 1.0.3 =
* Tweak - Sortable Template list for Free First.

= 1.0.2 =
* Fix - Wira Theme Installation Dependency.

= 1.0.1 =
* Add compatibility with wira fse themes.
* Fix - plugin dependency checklist installation.

= 1.0.0 =
* Initial release.
