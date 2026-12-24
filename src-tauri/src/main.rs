#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{webview::NewWindowResponse, WebviewUrl, WebviewWindowBuilder};

#[cfg(windows)]
fn open_in_browser(url: &tauri::Url) {
    use std::ptr::{null, null_mut};
    use windows_sys::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};

    let operation: Vec<u16> = "open\0".encode_utf16().collect();
    let target: Vec<u16> = url.as_str().encode_utf16().chain([0]).collect();
    // Dispatch the URL to the registered browser without invoking a command shell.
    unsafe {
        ShellExecuteW(
            null_mut(),
            operation.as_ptr(),
            target.as_ptr(),
            null(),
            null(),
            SW_SHOWNORMAL,
        );
    }
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let executable = std::env::current_exe()?;
            let folder = executable
                .parent()
                .ok_or_else(|| std::io::Error::other("Executable has no parent directory"))?;
            let data_directory = folder.join("TrMenu Editor Data");
            std::fs::create_dir_all(&data_directory)?;

            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("TrMenu Editor")
                .inner_size(1440.0, 900.0)
                .min_inner_size(800.0, 600.0)
                .data_directory(data_directory)
                .disable_drag_drop_handler()
                .on_navigation(|url| {
                    let local = matches!(url.scheme(), "http" | "https")
                        && url.host_str() == Some("tauri.localhost")
                        && url.port().is_none();
                    #[cfg(windows)]
                    if !local && matches!(url.scheme(), "http" | "https") {
                        open_in_browser(url);
                    }
                    local
                })
                .on_new_window(|url, _| {
                    #[cfg(windows)]
                    if matches!(url.scheme(), "http" | "https") {
                        open_in_browser(&url);
                    }
                    NewWindowResponse::Deny
                })
                .build()?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Failed to start TrMenu Editor");
}
