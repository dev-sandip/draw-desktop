// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Desktop executable entry point for the Tauri application

// Prevent an extra console window when Windows launches the release executable
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    draw_desktop_lib::run()
}
