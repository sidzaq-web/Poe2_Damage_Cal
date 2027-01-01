//! Loads Path of Building codes from build links.
//! The raw addresses are the ones Path of Building 2 itself uses.
use std::time::Duration;

const MAX: u64 = 4_000_000;

/// The address of the plain code behind a build link, or None when the link is not one we know.
pub fn raw_url(link: &str) -> Option<String> {
    let link = link.trim();
    let rest = link.strip_prefix("https://").or_else(|| link.strip_prefix("http://")).unwrap_or(link);
    let rest = rest.split(['?', '#']).next()?.trim_end_matches('/');
    let (host, path) = rest.split_once('/')?;
    let host = host.to_ascii_lowercase();
    let host = host.strip_prefix("www.").unwrap_or(&host);
    let under = |prefix: &str| path.strip_prefix(prefix);
    let (id, make): (&str, fn(&str) -> String) = match host {
        "pobb.in" => (path, |i| format!("https://pobb.in/pob/{i}")),
        "poe.ninja" => (under("poe2/pob/").or_else(|| under("pob/"))?, |i| format!("https://poe.ninja/poe2/pob/raw/{i}")),
        "poe2.ninja" => (under("pob/")?, |i| format!("https://poe.ninja/poe2/pob/raw/{i}")),
        "maxroll.gg" => (under("poe2/pob/")?, |i| format!("https://maxroll.gg/poe2/api/pob/{i}")),
        "pob.codes" => (under("b/")?, |i| format!("https://api.pob.codes/{i}/raw")),
        "poe2db.tw" => (under("pob/")?, |i| format!("https://poe2db.tw/pob/{i}/raw")),
        "pastebin.com" => (path, |i| format!("https://pastebin.com/raw/{i}")),
        "rentry.co" => (path, |i| format!("https://rentry.co/paste/{i}/raw")),
        _ => return None,
    };
    let ok = !id.is_empty() && id.len() <= 80 && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    ok.then(|| make(id))
}

/// A build code is one long run of base64. Anything else, such as an error page, is refused.
pub fn clean_code(text: &str) -> Option<String> {
    let code: String = text.chars().filter(|c| !c.is_whitespace()).collect();
    let ok = code.len() > 100 && code.chars().all(|c| c.is_ascii_alphanumeric() || "-_+/=".contains(c));
    ok.then_some(code)
}

pub fn load(link: &str) -> Result<String, String> {
    let url = raw_url(link).ok_or("That link is not a build link this app knows.")?;
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(20)))
        .https_only(true)
        .max_redirects(3)
        .user_agent("PoE2-damage-calculator/1.0 (desktop app)")
        .build()
        .into();
    let mut answer = agent.get(&url).call().map_err(|e| match e {
        ureq::Error::StatusCode(404) => "There is no build behind that link. Check that it is complete.".to_string(),
        ureq::Error::StatusCode(c) => format!("The site did not give the build (error {c}). Copy its code and paste that instead."),
        _ => "The site could not be reached. Check your internet connection and try again.".to_string(),
    })?;
    let text = answer
        .body_mut()
        .with_config()
        .limit(MAX)
        .read_to_string()
        .map_err(|_| "The build could not be downloaded. Try again.".to_string())?;
    clean_code(&text).ok_or_else(|| "The site did not give a build code. Copy the code from its page and paste that instead.".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knows_the_build_sites() {
        for (link, raw) in [
            ("https://pobb.in/AbC_12-x", "https://pobb.in/pob/AbC_12-x"),
            ("  https://poe.ninja/poe2/pob/1a2b3\n", "https://poe.ninja/poe2/pob/raw/1a2b3"),
            ("poe.ninja/pob/1a2b3/", "https://poe.ninja/poe2/pob/raw/1a2b3"),
            ("https://maxroll.gg/poe2/pob/zz9", "https://maxroll.gg/poe2/api/pob/zz9"),
            ("https://pob.codes/b/q1?x=2", "https://api.pob.codes/q1/raw"),
            ("https://poe2db.tw/pob/q1", "https://poe2db.tw/pob/q1/raw"),
            ("https://www.pastebin.com/Abc123", "https://pastebin.com/raw/Abc123"),
        ] {
            assert_eq!(raw_url(link).as_deref(), Some(raw), "{link}");
        }
    }

    #[test]
    fn refuses_everything_else() {
        for link in [
            "https://example.com/abc",
            "https://pobb.in/",
            "https://pobb.in/../../x",
            "https://pobb.in.evil.com/abc",
            "https://user@pobb.in/abc",
            "https://poe.ninja/poe2/profile/Name-1234",
            "file:///C:/Windows/win.ini",
            "eNqVWl",
        ] {
            assert_eq!(raw_url(link), None, "{link}");
        }
    }

    #[test]
    fn only_takes_codes() {
        assert!(clean_code("<!DOCTYPE html><html>").is_none());
        assert!(clean_code("short").is_none());
        let code = "eNq".repeat(60);
        assert_eq!(clean_code(&format!("{code}\r\n")), Some(code));
    }
}
