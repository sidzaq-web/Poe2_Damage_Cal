//! Saves builds where they are useful: the game's own Build Planner folder, or Downloads.
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

pub struct Saved {
    pub path: PathBuf,
    /// True when the file is in the folder the game reads.
    pub in_game: bool,
}

/// Turns any text into a file name that is safe on Windows.
pub fn safe_name(name: &str) -> String {
    let s: String = name.chars().map(|c| if c.is_control() || "\\/:*?\"<>|".contains(c) { '-' } else { c }).take(80).collect();
    let s = s.trim().trim_end_matches(['.', ' ']).trim_start_matches('.').to_string();
    let stem = s.split('.').next().unwrap_or("").trim().to_ascii_uppercase();
    let device = ["CON", "PRN", "AUX", "NUL"].contains(&stem.as_str())
        || (stem.len() == 4 && (stem.starts_with("COM") || stem.starts_with("LPT")) && stem.ends_with(|c: char| c.is_ascii_digit()));
    if s.is_empty() || device { format!("Build {s}").trim().to_string() } else { s }
}

/// Writes a new file and never replaces one that is already there.
fn write_new(dir: &Path, name: &str, ext: &str, text: &str) -> std::io::Result<PathBuf> {
    fs::create_dir_all(dir)?;
    for n in 1..1000 {
        let file = if n == 1 { format!("{name}.{ext}") } else { format!("{name} ({n}).{ext}") };
        let path = dir.join(file);
        match fs::OpenOptions::new().write(true).create_new(true).open(&path) {
            Ok(mut f) => {
                f.write_all(text.as_bytes())?;
                return Ok(path);
            }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(e),
        }
    }
    Err(std::io::Error::other("too many files with that name"))
}

pub fn save_in(documents: Option<PathBuf>, downloads: Option<PathBuf>, name: &str, text: &str, json: bool) -> Result<Saved, String> {
    let name = safe_name(name);
    let game = documents.map(|d| d.join("My Games").join("Path of Exile 2")).filter(|d| !json && d.is_dir());
    let fail = |_| "The file could not be saved. Check that the disk is not full and try again.".to_string();
    if let Some(dir) = game {
        return write_new(&dir.join("BuildPlanner"), &name, "build", text).map(|path| Saved { path, in_game: true }).map_err(fail);
    }
    let dir = downloads.ok_or("Your Downloads folder could not be found.")?;
    write_new(&dir, &name, if json { "json" } else { "build" }, text).map(|path| Saved { path, in_game: false }).map_err(fail)
}

pub fn save(name: &str, text: &str, json: bool) -> Result<Saved, String> {
    save_in(dirs::document_dir(), dirs::download_dir(), name, text, json)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(n: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("poe2-core-{n}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn names_are_safe() {
        assert_eq!(safe_name("Monk: Ice/Shot?"), "Monk- Ice-Shot-");
        assert_eq!(safe_name("..\\..\\evil"), "-..-evil");
        assert_eq!(safe_name("nul"), "Build nul");
        assert_eq!(safe_name("  "), "Build");
        assert_eq!(safe_name("นักบวช"), "นักบวช");
    }

    #[test]
    fn goes_to_the_game_folder_when_there_is_one() {
        let d = temp("game");
        fs::create_dir_all(d.join("docs/My Games/Path of Exile 2")).unwrap();
        let go = |json| save_in(Some(d.join("docs")), Some(d.join("down")), "My build", "{}", json).unwrap();
        let a = go(false);
        assert!(a.in_game && a.path.ends_with("BuildPlanner/My build.build"));
        assert!(go(false).path.ends_with("BuildPlanner/My build (2).build"), "the first file is kept");
        let j = go(true);
        assert!(!j.in_game && j.path.ends_with("down/My build.json"));
        fs::remove_dir_all(d).unwrap();
    }

    #[test]
    fn goes_to_downloads_without_the_game() {
        let d = temp("nogame");
        let a = save_in(Some(d.join("docs")), Some(d.join("down")), "b", "{\"a\":1}", false).unwrap();
        assert!(!a.in_game && a.path.ends_with("down/b.build"));
        assert_eq!(fs::read_to_string(a.path).unwrap(), "{\"a\":1}");
        assert!(!d.join("docs").exists(), "no game folder is made up");
        fs::remove_dir_all(d).unwrap();
    }
}
