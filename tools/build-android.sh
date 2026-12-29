#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
MARKET_SOURCE="${1:-https://124.220.71.133/moe-market}"
cd "$PROJECT_ROOT"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
if [[ -d /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ]]; then
  export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home}"
fi
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi
if [[ ! -d "$ANDROID_HOME/platforms/android-36" ]]; then
  echo '需要 Android SDK platform 36。请设置 ANDROID_HOME。' >&2; exit 1
fi
python3 - "$PROJECT_ROOT" "$ANDROID_HOME" <<'PY'
from pathlib import Path
import secrets,subprocess,sys,os
root=Path(sys.argv[1]); sdk=Path(sys.argv[2]).resolve()
(root/'android/local.properties').write_text(f'sdk.dir={sdk}\n')
properties=root/'android/signing.properties'
if not properties.exists():
    directory=root/'android/keystore'; directory.mkdir(exist_ok=True,mode=0o700)
    store=directory/'moe-market.jks'
    if store.exists():
        raise SystemExit('已有签名密钥，请恢复 signing.properties 后构建；不会覆盖现有密钥。')
    password=secrets.token_urlsafe(32)
    environment=dict(os.environ,MOE_KEY_PASSWORD=password)
    subprocess.run(['keytool','-genkeypair','-keystore',str(store),'-storetype','PKCS12','-alias','moe-market',
      '-storepass:env','MOE_KEY_PASSWORD','-keypass:env','MOE_KEY_PASSWORD','-keyalg','RSA','-keysize','3072',
      '-validity','10000','-dname','CN=moercat, OU=Independent Apps, O=moercat'],env=environment,check=True,capture_output=True)
    properties.write_text('storeFile=keystore/moe-market.jks\nstorePassword='+password+'\nkeyAlias=moe-market\nkeyPassword='+password+'\n')
    properties.chmod(0o600); store.chmod(0o600)
PY
cd "$PROJECT_ROOT/android"
if [[ "${MOE_USE_GRADLE:-0}" == 1 ]]; then
  ./gradlew --no-daemon --console=plain :app:assembleRelease "-PmarketSource=$MARKET_SOURCE"
else
  python3 "$PROJECT_ROOT/tools/compile_android.py" --source "$MARKET_SOURCE"
fi
cd "$PROJECT_ROOT"
python3 - <<'PY'
from pathlib import Path
import sys,shutil,os
sys.path.insert(0,str(Path.cwd()/'tools'))
import manage
apk=Path('android/app/build/outputs/apk/release/app-release.apk').resolve()
info=manage.inspect_apk(apk)
name=f'miaocang-{info["version"]}.apk'
shutil.copy2(apk,Path('artifacts')/name)
shutil.copy2(apk,Path('data/packages')/name)
if os.environ.get('MOE_UPDATE_MARKET') == '1':
    manage.atomic_json(Path('data/market.json'),dict(info,downloadUrl=f'packages/{name}'))
print(f'可安装 APK：{Path("artifacts").resolve()/name}')
PY
