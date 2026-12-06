#!/usr/bin/env python3
"""Добавляет глубокую ссылку lumen-<id>:// в AndroidManifest Capacitor-проекта.
Использование: python3 add_deeplink.py <AndroidManifest.xml> <scheme>
"""
import sys, re

path, scheme = sys.argv[1], sys.argv[2]
xml = open(path, encoding="utf-8").read()

if scheme in xml:
    print("схема уже есть"); sys.exit(0)

filter = f'''
            <intent-filter android:autoVerify="false">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="{scheme}" />
            </intent-filter>
'''

# вставить перед закрывающим </activity>
idx = xml.rfind("</activity>")
if idx == -1:
    print("не найден </activity>"); sys.exit(1)
xml = xml[:idx] + filter + "        " + xml[idx:]
open(path, "w", encoding="utf-8").write(xml)
print("схема добавлена:", scheme)
