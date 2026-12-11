package com.inktrail.probe;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.provider.Settings;
import android.widget.*;
import android.content.SharedPreferences;
public class MainActivity extends Activity {
 TextView result; LinearLayout library, approved; EditText host, search; SharedPreferences prefs;
 final SharedPreferences.OnSharedPreferenceChangeListener listener=(p,k)->showResult();
 void showResult(){if(result!=null)result.setText(prefs.getString("result","No chapter detected yet."));
 if(approved!=null){approved.removeAllViews();for(String site:ApprovedHosts.get(prefs)){Button remove=new Button(this);remove.setText("Remove "+site);remove.setOnClickListener(v->{java.util.Set<String> hosts=ApprovedHosts.get(prefs);hosts.remove(site);ApprovedHosts.save(prefs,hosts);});approved.addView(remove);}}
 if(library==null)return;library.removeAllViews();
 String query=search==null?"":search.getText().toString().trim().toLowerCase(java.util.Locale.ROOT);
 for(org.json.JSONObject row:LibraryStore.rows(prefs)){
 if(!(row.optString("title")+" "+row.optString("host")).toLowerCase(java.util.Locale.ROOT).contains(query))continue;
 TextView title=new TextView(this);title.setTextSize(19);title.setText(row.optString("title")+" · Chapter "+row.optString("last"));library.addView(title);
 TextView details=new TextView(this);details.setText(row.optString("host")+" · "+row.optJSONArray("history").length()+" visited chapters");library.addView(details);
 Button history=new Button(this);history.setText("Chapter history");history.setOnClickListener(v->{org.json.JSONArray entries=row.optJSONArray("history");String[] chapters=new String[entries.length()];for(int i=0;i<chapters.length;i++)chapters[i]="Chapter "+entries.optString(chapters.length-1-i);new android.app.AlertDialog.Builder(this).setTitle("Visited chapters").setItems(chapters,null).setPositiveButton("Close",null).show();});library.addView(history);
 Button rename=new Button(this);rename.setText("Rename manga");rename.setOnClickListener(v->{EditText name=new EditText(this);name.setSingleLine(true);name.setText(row.optString("title"));android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this).setTitle("Rename manga").setView(name).setNegativeButton("Cancel",null).setPositiveButton("Save",null).create();dialog.setOnShowListener(d->dialog.getButton(-1).setOnClickListener(w->{if(LibraryStore.rename(prefs,row.optString("key"),name.getText().toString()))dialog.dismiss();else name.setError("Enter a title of 1–180 characters");}));dialog.show();});library.addView(rename);
 Button correct=new Button(this);correct.setText("Correct last chapter");correct.setOnClickListener(v->{EditText number=new EditText(this);number.setSingleLine(true);number.setInputType(8194);number.setText(row.optString("last"));android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this).setTitle("Correct chapter number").setMessage("Updates the last chapter label and history, not its saved URL.").setView(number).setNegativeButton("Cancel",null).setPositiveButton("Save",null).create();dialog.setOnShowListener(d->dialog.getButton(-1).setOnClickListener(w->{if(LibraryStore.correct(prefs,row.optString("key"),number.getText().toString()))dialog.dismiss();else number.setError("Enter a valid chapter number");}));dialog.show();});library.addView(correct);
 Button delete=new Button(this);delete.setText("Delete manga");delete.setOnClickListener(v->new android.app.AlertDialog.Builder(this).setTitle("Delete "+row.optString("title")+"?").setMessage("Removes this manga and its local chapter history. Visiting it again can recreate it.").setNegativeButton("Cancel",null).setPositiveButton("Delete",(d,w)->LibraryStore.delete(prefs,row.optString("key"))).show());library.addView(delete);
 Button open=new Button(this);open.setText("Open last chapter");open.setOnClickListener(v->{try{Intent i=new Intent(Intent.ACTION_VIEW,android.net.Uri.parse("https://"+row.optString("host")+row.optString("path")));i.setPackage("com.brave.browser");startActivity(i);}catch(Exception e){Toast.makeText(this,"Could not open Brave",Toast.LENGTH_SHORT).show();}});library.addView(open);
 }
 }
 @Override public void onCreate(Bundle b){super.onCreate(b);prefs=getSharedPreferences("probe",0);
 LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(32,64,32,32);
 TextView intro=new TextView(this);intro.setText("InkTrail detection test\nAdd approved website hostnames, e.g. example.org. Only Brave address-bar URLs on those hosts are processed. No internet permission. Opening a chapter is not proof of completion.");l.addView(intro);
 host=new EditText(this);host.setSingleLine(true);host.setHint("Website hostname");l.addView(host);
 Button save=new Button(this);save.setText("Approve website");save.setOnClickListener(v->{String s=host.getText().toString().trim().toLowerCase(java.util.Locale.ROOT);if(!ApprovedHosts.valid(s)){host.setError("Enter hostname only");return;}java.util.Set<String> hosts=ApprovedHosts.get(prefs);hosts.add(s);ApprovedHosts.save(prefs,hosts);host.setText("");});l.addView(save);approved=new LinearLayout(this);approved.setOrientation(1);l.addView(approved);
 Button enable=new Button(this);enable.setText("Open Accessibility settings");enable.setOnClickListener(v->startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));l.addView(enable);
 result=new TextView(this);result.setTextSize(20);l.addView(result);Button clear=new Button(this);clear.setText("Clear result");clear.setOnClickListener(v->prefs.edit().remove("result").apply());l.addView(clear);TextView heading=new TextView(this);heading.setText("Reading library");heading.setTextSize(24);l.addView(heading);
 Button export=new Button(this);export.setText("Export library backup");export.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"inktrail-android-backup.json");startActivityForResult(i,71);});l.addView(export);
 Button restore=new Button(this);restore.setText("Restore library backup");restore.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,72);});l.addView(restore);
 search=new EditText(this);search.setSingleLine(true);search.setHint("Search manga or website");l.addView(search);search.addTextChangedListener(new android.text.TextWatcher(){public void beforeTextChanged(CharSequence s,int start,int count,int after){}public void onTextChanged(CharSequence s,int start,int before,int count){showResult();}public void afterTextChanged(android.text.Editable e){}});library=new LinearLayout(this);library.setOrientation(1);l.addView(library);ScrollView scroll=new ScrollView(this);scroll.addView(l);setContentView(scroll);showResult();}
 @Override protected void onActivityResult(int request,int code,Intent data){super.onActivityResult(request,code,data);if(code!=RESULT_OK||data==null||data.getData()==null||(request!=71&&request!=72))return;
 try{
 if(request==71){try(java.io.OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){if(out==null)throw new java.io.IOException();out.write(LocalBackup.exportData(prefs).getBytes(java.nio.charset.StandardCharsets.UTF_8));}Toast.makeText(this,"Backup exported",Toast.LENGTH_SHORT).show();}
 else {java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();try(java.io.InputStream in=getContentResolver().openInputStream(data.getData())){if(in==null)throw new java.io.IOException();byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(bytes.size()+n>8*1024*1024)throw new java.io.IOException("Backup too large");bytes.write(buf,0,n);}}
 org.json.JSONObject restored=LocalBackup.validate(new String(bytes.toByteArray(),java.nio.charset.StandardCharsets.UTF_8));
 new android.app.AlertDialog.Builder(this).setTitle("Replace local library?").setMessage("Restore "+restored.length()+" manga records. This replaces your current library. Approved websites are unchanged.").setNegativeButton("Cancel",null).setPositiveButton("Restore",(d,w)->{prefs.edit().putString("library",restored.toString()).remove("result").apply();Toast.makeText(this,"Library restored",Toast.LENGTH_SHORT).show();}).show();}
 }catch(Exception e){Toast.makeText(this,"Backup operation failed or file invalid",Toast.LENGTH_LONG).show();}
 }
 @Override protected void onResume(){super.onResume();prefs.registerOnSharedPreferenceChangeListener(listener);showResult();}
 @Override protected void onPause(){prefs.unregisterOnSharedPreferenceChangeListener(listener);super.onPause();}
}
