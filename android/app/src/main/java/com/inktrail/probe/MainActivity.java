package com.inktrail.probe;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.provider.Settings;
import android.widget.*;
import android.content.SharedPreferences;
public class MainActivity extends Activity {
 TextView result; EditText host; SharedPreferences prefs;
 final SharedPreferences.OnSharedPreferenceChangeListener listener=(p,k)->showResult();
 void showResult(){if(result!=null)result.setText(prefs.getString("result","No chapter detected yet."));}
 @Override public void onCreate(Bundle b){super.onCreate(b);prefs=getSharedPreferences("probe",0);
 LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(32,64,32,32);
 TextView intro=new TextView(this);intro.setText("InkTrail detection test\nEnter one approved website hostname, e.g. example.org. Only Brave address-bar URLs on that host are processed. No internet permission. Opening a chapter is not proof of completion.");l.addView(intro);
 host=new EditText(this);host.setSingleLine(true);host.setHint("Website hostname");host.setText(prefs.getString("host",""));l.addView(host);
 Button save=new Button(this);save.setText("Approve website");save.setOnClickListener(v->{String s=host.getText().toString().trim().toLowerCase(java.util.Locale.ROOT);if(!s.matches("[a-z0-9.-]+")||!s.contains(".")){host.setError("Enter hostname only");return;}prefs.edit().putString("host",s).remove("result").apply();});l.addView(save);
 Button enable=new Button(this);enable.setText("Open Accessibility settings");enable.setOnClickListener(v->startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));l.addView(enable);
 result=new TextView(this);result.setTextSize(20);l.addView(result);Button clear=new Button(this);clear.setText("Clear result");clear.setOnClickListener(v->prefs.edit().remove("result").apply());l.addView(clear);setContentView(l);showResult();}
 @Override protected void onResume(){super.onResume();prefs.registerOnSharedPreferenceChangeListener(listener);showResult();}
 @Override protected void onPause(){prefs.unregisterOnSharedPreferenceChangeListener(listener);super.onPause();}
}
