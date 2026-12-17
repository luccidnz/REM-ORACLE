import appConfig from '../app.json';
import {clearDraft} from '@/services/draft/draftStorage';
import {useCallback,useEffect,useRef,useState} from 'react';
import { AppState,Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router,useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { Screen } from '@/components/ui/Screen';
import {MorningEchoSettings} from '@/components/ui/MorningEchoSettings';
import { GlassCard } from '@/components/ui/GlassCard';
import { OracleButton } from '@/components/ui/OracleButton';
import { SectionLabel } from '@/components/ui/Typography';
import { useDreamStore } from '@/stores/useDreamStore';
import { useEntitlements, useSettingsStore } from '@/stores/useSettingsStore';
import { MAP_THEMES } from '@/components/map/theme';
import { DreamRepository } from '@/db/repositories/DreamRepository';
import { BackupService } from '@/services/backup/BackupService';
import { colours, radius, spacing, typography } from '@/theme/tokens';
import { TESTER_TOOLS_ENABLED } from '@/config/runtimeProfile';
import type { AppSettings } from '@/core/settings/settings';
import { OracleAlert } from '@/services/ui/OracleAlert';

const qualities = ['auto', 'high', 'balanced', 'battery'] as const;

export default function SettingsScreen() {
  const settings = useSettingsStore();
  const [vaultBusy,setVaultBusy]=useState(false);
  const [qualityPending,setQualityPending]=useState(false);
  const qualityLock=useRef(false);
  const [sealedMode,setSealedMode]=useState<'export'|'recover'|null>(null);
  const [passphrase,setPassphrase]=useState('');
  const [confirmPhrase,setConfirmPhrase]=useState('');
  const [selectedEnvelope,setSelectedEnvelope]=useState<string|null>(null);
  const pickerActive=useRef(false);
  const recoveryEpoch=useRef(0);
  const closeSealed=useCallback(()=>{recoveryEpoch.current++;setSelectedEnvelope(null);setPassphrase('');setConfirmPhrase('');setSealedMode(null);},[]);
  useFocusEffect(useCallback(()=>()=>closeSealed(),[closeSealed]));
  useEffect(()=>{const subscription=AppState.addEventListener('change',state=>{if(state!=='active'&&!pickerActive.current)closeSealed();});return()=>subscription.remove();},[closeSealed]);
  const [echoFailed,setEchoFailed]=useState(false);
  const [echoStatus,setEchoStatus]=useState<Awaited<ReturnType<typeof DreamRepository.echoStatus>>|null>(null);
  const readEchoCoverage=()=>{const state=useDreamStore.getState();return DreamRepository.echoStatus(!state.error&&!state.loading?state.dreams.map(d=>d.id):undefined);};
  useEffect(()=>{let active=true;void readEchoCoverage().then(status=>{if(active)setEchoStatus(status);}).catch(()=>{if(active)setEchoFailed(true);});return()=>{active=false;};},[]);
  const refreshEchoStatus=async()=>{try{setEchoStatus(await readEchoCoverage());setEchoFailed(false);}catch{setEchoStatus(null);setEchoFailed(true);}};
  const vaultLock=useRef(false);
  const runVaultAction=async(action:()=>Promise<void>)=>{if(vaultLock.current)return;vaultLock.current=true;setVaultBusy(true);try{await action();}finally{await refreshEchoStatus();vaultLock.current=false;setVaultBusy(false);}};
  const [protection,setProtection]=useState<'checking'|'granted'|'unprotected'|'unavailable'>('checking');
  const [protecting,setProtecting]=useState(false);
  const protectionLock=useRef(false);
  const [protectionResult,setProtectionResult]=useState<string|null>(null);
  useEffect(()=>{let active=true;const check=async()=>{try{const status=Platform.OS==='web'&&typeof navigator!=='undefined'&&navigator.storage?.persisted?await navigator.storage.persisted()?'granted':'unprotected':'unavailable';if(active)setProtection(status);}catch{if(active)setProtection('unavailable');}};void check();return()=>{active=false;};},[]);
  const protectStorage=async()=>{
    if(protectionLock.current||Platform.OS!=='web')return;
    protectionLock.current=true;setProtecting(true);setProtectionResult(null);
    try{
      if(!navigator.storage?.persist||!navigator.storage?.persisted){setProtection('unavailable');setProtectionResult('This browser does not support storage protection requests. Keep an external backup.');return;}
      await navigator.storage.persist();
      const granted=await navigator.storage.persisted();
      setProtection(granted?'granted':'unprotected');
      setProtectionResult(granted?'Browser protection granted. Keep an external backup as well.':'Browser did not grant protection. Chrome may decide automatically without showing a prompt. Your local vault is unchanged; keep an external backup.');
    }catch{setProtection('unavailable');setProtectionResult('The browser could not complete the protection request. Your local vault is unchanged. Try again or keep an external backup.');}
    finally{protectionLock.current=false;setProtecting(false);}
  };
  const vaultError=useDreamStore((state)=>state.error);
  const vaultReading=useDreamStore((state)=>state.loading||state.saving);
  const mutationBlocked=Boolean(vaultError)||vaultReading;
  const mayMutateVault=()=>{const state=useDreamStore.getState();if(state.error||state.loading||state.saving){OracleAlert.alert('Vault busy or unavailable','Wait for a verified journal read before changing the vault.');return false;}return true;};
  const hydrateDreams = useDreamStore((state) => state.hydrate);
  const clearVault = useDreamStore((state) => state.clearVault);
  const update = useSettingsStore((state) => state.update);
  const entitlements = useEntitlements();
  const premiumThemesUnlocked = entitlements.limits['themes.premium'] === true;
  const chooseQuality=async(value:typeof qualities[number])=>{
    if(qualityLock.current)return;
    qualityLock.current=true;setQualityPending(true);
    try{await update('mapQuality',value);if(useSettingsStore.getState().mapQuality!==value)throw Error('Graphics quality was not saved.');}
    catch(error){OracleAlert.alert('Setting not saved',error instanceof Error?error.message:'Graphics quality could not be saved.');}
    finally{qualityLock.current=false;setQualityPending(false);}
  };

  const safeUpdate = async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    try {
      await update(key, value);
    } catch (error) {
      OracleAlert.alert('Setting not saved', error instanceof Error ? error.message : 'The setting could not be written to the local vault.');
    }
  };

  const exportBackup = async () => {
    try {
      await runVaultAction(async()=>{
        const records=await DreamRepository.list();
        if(!records.length){OracleAlert.alert('No records available to export','The vault read returned zero dreams. If you expected records, stop and use the read-only storage diagnostic.');return;}
        await BackupService.exportDreams(records);
        if(Platform.OS!=='web')OracleAlert.alert('Share sheet completed','The temporary JSON was verified, but the app cannot confirm that you saved a separate copy. Locate it in your chosen private folder. This file is not encrypted and excludes voice recordings.');
      });
    } catch (error) {
      OracleAlert.alert('Export failed', error instanceof Error ? error.message : 'Could not create the backup.');
    }
  };

  const chooseEncrypted=()=>{
    if(vaultLock.current||!mayMutateVault())return;
    closeSealed();
    const epoch=recoveryEpoch.current;
    pickerActive.current=true;
    void runVaultAction(async()=>{
      try{
        const envelope=await BackupService.pickEncrypted();
        if(envelope===null||recoveryEpoch.current!==epoch)return;
        setSelectedEnvelope(envelope);setSealedMode('recover');
      }catch(error){if(recoveryEpoch.current===epoch)OracleAlert.alert('Encrypted backup selection failed',error instanceof Error?error.message:'The selected file could not be read.');}
      finally{pickerActive.current=false;}
    });
  };
  const runEncrypted=()=>{
    if(vaultLock.current||!sealedMode||!mayMutateVault()||passphrase.length<16||passphrase.length>1024||(sealedMode==='export'&&passphrase!==confirmPhrase)||(sealedMode==='recover'&&!selectedEnvelope))return;
    const mode=sealedMode,phrase=passphrase,envelope=selectedEnvelope;closeSealed();
    void runVaultAction(async()=>{try{
      if(mode==='export'){
        const records=await DreamRepository.list();if(!records.length){OracleAlert.alert('No records available to export','If you expected dreams, stop and inspect your vault.');return;}
        await BackupService.exportEncrypted(records,phrase);
        OracleAlert.alert('Encrypted download requested','Check that the file was saved outside the app. Keep another copy and your passphrase separately. No automatic upload has occurred.');
      }else{
        if(envelope===null)return;
        const result=await BackupService.mergeEncrypted(envelope,phrase,mayMutateVault);
        if(!await verifyVaultCount(result.total))return;
        OracleAlert.alert('Encrypted recovery complete',result.added+' restored · '+result.skipped+' already present · '+result.total+' total dreams.');
      }
    }catch(error){OracleAlert.alert('Encrypted backup operation failed',error instanceof Error?error.message:'The encrypted backup could not be processed.');}});
  };

  // The store may report hydration errors without rejecting its promise.
  const verifyVaultCount=async(expected:number)=>{
    await hydrateDreams();
    const state=useDreamStore.getState();
    if(state.error||state.dreams.length!==expected){
      OracleAlert.alert('Vault readback unverified','The operation finished, but the journal could not confirm the expected records. Keep your original backup and use Vault Guardian before retrying.');
      return false;
    }
    return true;
  };
  const changeEcho=(forceDisable=false)=>{
    if(vaultLock.current)return;
    const enabled=forceDisable||echoStatus?.enabled===true;
    OracleAlert.alert(enabled?'Disable Vault Echo?':'Enable Vault Echo?',enabled?'The local recovery checkpoint will be erased. Your journal and external backup files will not be changed.':'Keep one additional, private text checkpoint on this device. It is not encrypted separately, excludes voice recordings, and can be lost if browser data or the device is erased. It is updated after verified journal changes and never restored automatically.',[
      {text:'Cancel',style:'cancel'},
      {text:enabled?'Disable and erase checkpoint':'Enable checkpoints',onPress:()=>{void runVaultAction(async()=>{
        try{
          if(enabled)await DreamRepository.disableEcho();
          else{if(!mayMutateVault())return;await DreamRepository.enableEcho();}
        }catch{OracleAlert.alert('Vault Echo unavailable','Checkpoint settings could not be verified. Keep a separate external backup.');}
      });}},
    ]);
  };
  const recoverCheckpoint=()=>{
    if(vaultLock.current||!mayMutateVault())return;
    OracleAlert.alert('Recover from Vault Echo?', 'Restore missing dream IDs from your local checkpoint. Existing records stay intact. Voice recordings are not included.',[
      {text:'Cancel',style:'cancel'},
      {text:'Recover checkpoint',onPress:()=>{void runVaultAction(async()=>{
        try{
          const result=await DreamRepository.recoverEcho(mayMutateVault);
          if(!result){OracleAlert.alert('No checkpoint available','There is no verified local recovery checkpoint.');return;}
          if(!await verifyVaultCount(result.total))return;
          OracleAlert.alert('Checkpoint recovery complete',result.added+' restored · '+result.skipped+' already present · '+result.total+' total dreams.');
        }catch{OracleAlert.alert('Checkpoint recovery failed','The checkpoint could not be verified or restored. Keep your storage intact.');}
      });}},
    ]);
  };
  const recoverMissingDreams=()=>{
    if(vaultLock.current||!mayMutateVault())return;
    OracleAlert.alert('Recover missing dreams?', 'Choose a REM ORACLE JSON backup. Only missing dream IDs will be restored. Current dreams, favourites, pins and local voice notes stay intact. Map positions may be recalculated. Imported voice recordings are not included.',[
      {text:'Cancel',style:'cancel'},
      {text:'Choose recovery backup',onPress:()=>{
        void runVaultAction(async()=>{
          try{
            const result=await BackupService.pickAndMerge(mayMutateVault);
            if(result===null)return;
            if(!await verifyVaultCount(result.total))return;
            OracleAlert.alert('Recovery complete',result.added===0?'No missing dreams found. Your current vault was preserved.':result.added+' restored · '+result.skipped+' already present · '+result.total+' total dreams.');
          }catch(error){OracleAlert.alert('Recovery failed',error instanceof Error?error.message:'Unable to verify the selected backup.');}
        });
      }},
    ]);
  };
  const importBackup = () => {
    if(vaultLock.current||!mayMutateVault())return;
    OracleAlert.alert(
      'Replace the current vault?',
      'Importing a backup replaces every dream currently stored on this device. Export a separate copy first if you need to keep these dreams. Voice recordings are not contained in JSON backups.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Choose backup',
          onPress: () => {
            void runVaultAction(async () => {
              try {
                if(!mayMutateVault())return;
                const count = await BackupService.pickAndImport(mayMutateVault);
                if (count === null) return;
                if(!await verifyVaultCount(count))return;
                OracleAlert.alert('Vault restored', `${count} ${count === 1 ? 'dream' : 'dreams'} imported and the Dream Map rebuilt.`);
              } catch (error) {
                OracleAlert.alert('Import failed', error instanceof Error ? error.message : 'The selected file is not a valid REM ORACLE backup.');
              }
            });
          },
        },
      ],
    );
  };

  const confirmClear = () => {
    if(vaultLock.current||!mayMutateVault())return;
    OracleAlert.alert('Erase the entire dream vault?', 'Every dream, connection, analysis, attached voice note and unfinished recovery draft on this device will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Erase everything',
        style: 'destructive',
        onPress: () => {
          void runVaultAction(async () => {
            try {
              if(!mayMutateVault())return;
              await clearVault();
              if(!await verifyVaultCount(0))return;
              try{await clearDraft();}catch{OracleAlert.alert('Vault cleared; draft cleanup unverified','The journal is empty, but the unfinished text draft may remain. Retry draft removal if needed.');return;}
              OracleAlert.alert('Vault erased', 'The local dream vault has been cleared.');
            } catch (error) {
              OracleAlert.alert('Erase failed', error instanceof Error ? error.message : 'The local vault could not be erased.');
            }
          });
        },
      },
    ]);
  };

  const seedDemoUniverse = () => {
    if(vaultLock.current||!mayMutateVault())return;
    OracleAlert.alert(
      'Seed demo universe?',
      'This tester action replaces the current vault with the 12 fictional REM ORACLE demo dreams.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Seed demo universe',
          onPress: () => {
            void runVaultAction(async () => {
              try {
                if(!mayMutateVault())return;
                const demo = require('../demo/rem-oracle-demo-universe.json');
                const count = await BackupService.importJson(JSON.stringify(demo),mayMutateVault);
                if(!await verifyVaultCount(count))return;
                OracleAlert.alert('Demo universe ready', `${count} test dreams loaded and the Dream Map rebuilt.`);
              } catch (error) {
                OracleAlert.alert('Demo seed failed', error instanceof Error ? error.message : 'The bundled demo universe could not be loaded.');
              }
            });
          },
        },
      ],
    );
  };

  const setTesterTier = async (tier: 'free' | 'pro') => {
    try {
      await update('tier', tier);
      OracleAlert.alert('Tester entitlement changed', tier === 'pro' ? 'Tester: Pro is unlocked.' : 'Tester: returned to Free.');
    } catch (error) {
      OracleAlert.alert('Tester entitlement failed', error instanceof Error ? error.message : 'The tester entitlement could not be changed.');
    }
  };

  return (
    <Screen header={<View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.back} onPress={() => router.back()}><WebSafeIcon name="chevron-back" size={28} color={colours.text} /></Pressable><Text style={styles.headerTitle}>Settings</Text><View style={styles.back} /></View>}>
      {TESTER_TOOLS_ENABLED?<View testID="tester-build-identity" style={{padding:10,gap:4,borderRadius:radius.md,borderWidth:1,borderColor:colours.border,marginBottom:8}}>
        <Text style={styles.rowTitle}>Tester build · {process.env.EXPO_PUBLIC_REM_ORACLE_BUILD?.slice(0,7)||'local'}</Text>
        {Platform.OS==='web'&&typeof window!=='undefined'?<Text style={styles.backupNote}>{window.location.hostname==='rem-oracle-testers.pages.dev'?'Live tester':'Separate preview or local origin'} · {window.location.hostname}</Text>:null}
        <Text style={styles.backupNote}>{BackupService.encryptedAvailable()?'Vault Sanctuary encrypted backup available.':'Encrypted backup unavailable on this platform.'} Separate site addresses use separate local vaults.</Text>
      </View>:null}
      <SectionLabel style={styles.section}>Identity</SectionLabel>
      <GlassCard>
        <View style={styles.nameWrap}>
          <Text style={styles.rowTitle}>Display name</Text>
          <TextInput
            accessibilityLabel="Display name"
            value={settings.displayName}
            onChangeText={(value) => { void safeUpdate('displayName', value.slice(0, 40)); }}
            style={styles.nameInput}
            placeholder="Dreamer"
            placeholderTextColor={colours.textFaint}
          />
        </View>
      </GlassCard>

      <SectionLabel style={styles.section}>Ritual & Motion</SectionLabel>
      <GlassCard>
        <SettingSwitch icon="volume-high-outline" title="Ambient sound" body="Play gentle natural or low musical soundscapes. Choose a sound or volume in Universe Studio." value={settings.soundEnabled} onChange={(value) => safeUpdate('soundEnabled', value)} />
        <SettingSwitch icon="phone-portrait-outline" title="Haptic feedback" body="Subtle tactile response for meaningful actions." value={settings.hapticsEnabled} onChange={(value) => safeUpdate('hapticsEnabled', value)} />
        <SettingSwitch icon="accessibility-outline" title="Reduce motion" body="Keep the nine-second opening still and minimise drifting, pulsing and camera easing." value={settings.reduceMotion} onChange={(value) => safeUpdate('reduceMotion', value)} last />
      </GlassCard>

      <SectionLabel style={styles.section}>Dream Recall</SectionLabel>
      <MorningEchoSettings />

      <SectionLabel style={styles.section}>Dream Map Quality</SectionLabel>
      <GlassCard>
        <Text testID="map-quality-current" accessibilityLiveRegion="polite" style={[styles.rowBody,{paddingHorizontal:14,paddingTop:12}]}>{qualityPending?'Saving graphics quality…':'Current quality: '+settings.mapQuality.toUpperCase()}</Text>
        <View style={styles.qualityWrap}>
          {qualities.map((quality) => (
            <Pressable accessible testID={'map-quality-'+quality} accessibilityLabel={'Graphics quality '+quality} accessibilityRole="radio" accessibilityState={{checked:settings.mapQuality===quality,disabled:qualityPending}} disabled={qualityPending} key={quality} onPress={()=>void chooseQuality(quality)} style={[styles.quality, settings.mapQuality === quality && styles.qualityActive]}>
              <Text style={[styles.qualityTitle, settings.mapQuality === quality && styles.qualityTitleActive]}>{quality.toUpperCase()}</Text>
              <Text style={styles.qualityBody}>{quality === 'auto' ? 'Device-aware' : quality === 'high' ? 'Maximum glow' : quality === 'balanced' ? 'Smooth detail' : 'Lighter sculpture shading'}</Text>
            </Pressable>
          ))}
        </View>
      </GlassCard>

      <SectionLabel style={styles.section}>Map Atmosphere</SectionLabel>
      <View style={styles.themeGrid}>
        {Object.values(MAP_THEMES).map((theme) => {
          const locked = theme.premium && !premiumThemesUnlocked;
          const active = settings.mapTheme === theme.key;
          return (
            <Pressable
              key={theme.key}
              accessibilityRole="button"
              accessibilityLabel={`${theme.label}${locked ? ', unlock with Pro' : ''}`}
              accessibilityState={{ selected: active }}
              onPress={() => { if (locked) router.push('/paywall'); else void safeUpdate('mapTheme', theme.key); }}
              style={[styles.themeCard, active && { borderColor: theme.keyLight }, { backgroundColor: theme.background }]}
            >
              <LinearGradient pointerEvents="none" colors={[theme.secondaryNebula, theme.background]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.4 }} style={StyleSheet.absoluteFill} />
              <View accessible={false} style={[styles.themeOrbit, { borderColor: theme.connections + '99' }]}>
                <LinearGradient colors={[theme.keyLight, theme.primaryNebula, theme.voidColour]} start={{ x: 0.1, y: 0 }} end={{ x: 0.85, y: 0.85 }} style={styles.themeOrb} />
                <View style={[styles.orbitStar, { backgroundColor: theme.stars }]} />
              </View>
              <View style={{ flex: 1 }}><Text style={styles.themeTitle}>{theme.label}</Text><Text style={styles.themeBody}>{theme.description}</Text></View>
              <WebSafeIcon name={locked ? 'lock-closed-outline' : active ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={active ? theme.keyLight : locked ? colours.amber : colours.textFaint} />
            </Pressable>
          );
        })}
      </View>

      <OracleButton label="Open Universe Studio" secondary onPress={()=>router.push({pathname:'/(tabs)/map',params:{studio:'open'}})} style={{marginTop:12}}/>
      <SectionLabel style={styles.section}>Vault & Portability</SectionLabel>
      <GlassCard>
        <View style={styles.infoRow}>
          <View style={styles.rowIcon}><WebSafeIcon name="shield-checkmark-outline" size={22} color={colours.mint} /></View>
          <View style={{ flex: 1 }}><Text style={styles.rowTitle}>Local-first vault</Text><Text style={styles.rowBody}>Dreams, analysis, map positions, and settings stay in the app database on this device.</Text></View>
        </View>
        <View style={styles.backupActions}>
          {BackupService.encryptedAvailable()?<View style={{gap:8,padding:12,borderWidth:1,borderColor:colours.border,borderRadius:radius.md}}>
            <Text style={styles.rowTitle}>Vault Sanctuary · encrypted external backup</Text>
            <Text style={styles.backupNote}>Protect dream text and readings with a passphrase before downloading. Save the file outside this app, ideally on another device or in your private cloud storage. Audio is excluded. We cannot reset a lost passphrase.</Text>
            {sealedMode===null?<><OracleButton label="Create encrypted backup" secondary disabled={vaultBusy||mutationBlocked} onPress={()=>setSealedMode('export')}/><OracleButton label="Recover encrypted backup" secondary disabled={vaultBusy||mutationBlocked} onPress={chooseEncrypted}/></>:<>
              <Text style={styles.rowTitle}>{sealedMode==='export'?'Choose a unique passphrase':'Enter backup passphrase'}</Text>
              {sealedMode==='recover'?<Text testID="encrypted-file-selected" style={styles.backupNote}>Supported encrypted file selected. Enter its passphrase to authenticate and unlock it.</Text>:null}
              <TextInput accessibilityLabel="Backup passphrase" secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" maxLength={1024} value={passphrase} onChangeText={setPassphrase} style={styles.nameInput}/>
              {sealedMode==='export'?<TextInput accessibilityLabel="Confirm backup passphrase" secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" maxLength={1024} value={confirmPhrase} onChangeText={setConfirmPhrase} style={styles.nameInput}/>:null}
              <Text style={styles.backupNote}>{sealedMode==='export'?'Use at least 16 characters; several random words are better. Keep the passphrase separate from the file.':'Only missing dream IDs will be restored. Existing records are not replaced.'}</Text>
              <OracleButton label={sealedMode==='export'?'Encrypt and download':'Unlock and recover missing dreams'} disabled={vaultBusy||mutationBlocked||passphrase.length<16||(sealedMode==='export'&&passphrase!==confirmPhrase)} onPress={runEncrypted}/>
              <OracleButton label="Cancel encrypted backup" secondary onPress={closeSealed}/>
            </>}
          </View>:<Text style={styles.backupNote}>Encrypted external backups require a supported secure browser. Native support is not yet available; existing JSON backup options remain available.</Text>}
          <OracleButton label="Export JSON backup (audio excluded)" onPress={() => { void exportBackup(); }} disabled={vaultBusy} secondary />
          <View style={styles.protectionCard}>
            <Text style={styles.rowTitle}>Vault Echo · local recovery</Text>
            <Text accessibilityLiveRegion="polite" style={styles.rowBody}>{echoFailed?'Checkpoint status unavailable':!echoStatus?'Checking checkpoint status…':!echoStatus.available?'Checkpoint status unavailable':!echoStatus.enabled?'Off · optional additional text checkpoint':echoStatus.checkpoint?echoStatus.checkpoint.recordCount+' dreams · '+new Date(echoStatus.checkpoint.capturedAt).toLocaleString():'Enabled · no verified checkpoint yet'}</Text>
            {echoStatus?.coverage&&(echoStatus.coverage.missingFromJournal>0||echoStatus.coverage.missingFromCheckpoint>0)?<Text accessibilityRole="alert" style={[styles.backupNote,{color:colours.amber}]}>Checkpoint comparison: {echoStatus.coverage.missingFromJournal} missing from journal · {echoStatus.coverage.missingFromCheckpoint} missing from checkpoint. Review recovery before destructive actions.</Text>:null}
            {echoStatus?.warning?<Text style={styles.backupNote}>{echoStatus.warning}</Text>:null}
            {echoStatus?.available?<OracleButton label={echoStatus.enabled?'Disable Vault Echo':'Enable Vault Echo'} secondary disabled={vaultBusy||(!echoStatus.enabled&&mutationBlocked)} onPress={()=>changeEcho()}/>:null}
            {echoStatus&&!echoStatus.available?<OracleButton label="Erase checkpoint and disable" secondary disabled={vaultBusy} onPress={()=>changeEcho(true)}/>:null}
            {echoStatus?.checkpoint?<OracleButton label="Recover missing dreams from Vault Echo" secondary disabled={vaultBusy||mutationBlocked} onPress={recoverCheckpoint}/>:null}
            <OracleButton label="Refresh checkpoint status" secondary disabled={vaultBusy} onPress={()=>{void refreshEchoStatus();}}/>
            <Text style={styles.backupNote}>One optional local checkpoint, up to 1 million characters including metadata. No separate encryption or cloud upload. Export a private external backup for device loss or browser clearing.</Text>
          </View>
          <OracleButton label="Recover missing dreams from backup" onPress={recoverMissingDreams} disabled={vaultBusy||mutationBlocked} secondary/>
          <Text style={styles.backupNote}>Recommended: recover missing dreams without overwriting your current records. Replacement is a separate destructive action.</Text>
          <OracleButton label="Import & rebuild from backup" onPress={importBackup} disabled={vaultBusy||mutationBlocked} secondary />
          {vaultError?<Text accessibilityRole="alert" style={[styles.backupNote,{color:colours.amber}]}>Vault read unavailable. Replacement, demo seeding and erasing are locked until a successful read. Keep your original storage intact.</Text>:null}
          {vaultBusy?<Text accessibilityLiveRegion="polite" style={styles.backupNote}>Vault operation in progress…</Text>:null}
          <Text style={styles.backupNote}>Free for every dreamer. JSON backups are not encrypted. They contain private dream text, local analysis, map positions and metadata. Voice recordings are excluded. Store a copy outside this browser or device in a private location.</Text>
          {Platform.OS==='web'?<View style={styles.protectionCard}>
            <Text style={styles.rowTitle}>Browser storage protection</Text>
            <Text accessibilityLiveRegion="polite" style={styles.rowBody}>{protection==='granted'?'Granted — reduces automatic browser eviction, but does not prevent manual deletion or device loss.':protection==='unprotected'?'Not granted — this browser may evict local storage. Request protection and keep an external backup.':protection==='checking'?'Checking browser protection…':'Protection status is unavailable. Keep an external backup.'}</Text>
            {protecting?<Text accessibilityLiveRegion="polite" style={styles.backupNote}>Requesting browser protection…</Text>:null}
             {protectionResult?<Text testID="storage-protection-result" accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.backupNote,{color:protection==='granted'?colours.cyan:colours.amber}]}>{protectionResult}</Text>:null}
             {protection==='unprotected'||protection==='unavailable'?<OracleButton label={protecting?'Requesting storage protection…':'Request storage protection'} secondary disabled={protecting} onPress={()=>{void protectStorage();}}/>:null}
          </View>:null}
        </View>
      </GlassCard>

      {TESTER_TOOLS_ENABLED ? (
        <>
          <SectionLabel style={styles.section}>Internal Tester Lab</SectionLabel>
          <GlassCard strong>
            <View style={styles.testerWrap}>
              <Text style={styles.testerBody}>Only available in development/internal tester builds. These controls are not a real subscription flow.</Text>
              <OracleButton label="Seed demo universe" onPress={seedDemoUniverse} disabled={vaultBusy||mutationBlocked} secondary />
              <OracleButton label="Tester: Unlock Pro" onPress={() => { void setTesterTier('pro'); }} secondary />
              <OracleButton label="Tester: Return to Free" onPress={() => { void setTesterTier('free'); }} secondary />
            </View>
          </GlassCard>
        </>
      ) : null}

      <SectionLabel style={styles.section}>Interpretation Boundary</SectionLabel>
      <GlassCard strong>
        <Text style={styles.boundary}>REM ORACLE offers symbolic reflection and pattern-finding. It does not diagnose health conditions, prove supernatural claims, predict events, or know your personal meaning better than you do.</Text>
      </GlassCard>

      <SectionLabel style={styles.section}>Danger Zone</SectionLabel>
      <Pressable style={styles.dangerButton} accessibilityRole="button" accessibilityState={{disabled:vaultBusy||mutationBlocked}} disabled={vaultBusy||mutationBlocked} onPress={confirmClear}><WebSafeIcon name="trash-outline" size={20} color={colours.danger} /><Text style={styles.dangerText}>Erase the entire local vault</Text></Pressable>

      <Text style={styles.footer}>REM ORACLE {appConfig.expo.version} · Tohunga-Tech · Sovereign local foundation{TESTER_TOOLS_ENABLED?' · Build '+(process.env.EXPO_PUBLIC_REM_ORACLE_BUILD?.slice(0,7)||'local'):''}</Text>
    </Screen>
  );
}

function SettingSwitch({ icon, title, body, value, onChange, last }: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string; value: boolean; onChange: (value: boolean) => Promise<void>; last?: boolean }) {
  return (
    <View style={[styles.switchRow, !last && styles.divider]}>
      <View style={styles.rowIcon}><WebSafeIcon name={icon} size={22} color={colours.violetBright} /></View>
      <View style={{ flex: 1 }}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowBody}>{body}</Text></View>
      <Switch accessibilityLabel={title} value={value} onValueChange={(next) => { void onChange(next); }} trackColor={{ false: '#2D2A3B', true: '#635193' }} thumbColor={value ? '#E1CAFF' : '#AEA9BC'} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, backgroundColor: 'rgba(3,3,10,0.86)' },
  back: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.h2, color: colours.text },
  section: { color: colours.cyan, marginTop: spacing.xl, marginBottom: spacing.sm },
  nameWrap: { padding: 18 },
  nameInput: { ...typography.bodyStrong, color: colours.text, marginTop: 10, paddingHorizontal: 14, height: 50, borderRadius: radius.md, backgroundColor: colours.surfaceRaised, borderWidth: 1, borderColor: colours.border },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 84, paddingHorizontal: 16, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colours.border },
  rowIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(157,92,255,0.11)', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { ...typography.bodyStrong, color: colours.text },
  rowBody: { ...typography.caption, color: colours.textMuted, lineHeight: 18, marginTop: 2 },
  qualityWrap: { padding: 10, gap: 8, flexDirection: 'row', flexWrap: 'wrap' },
  quality: { flexBasis: '45%', flexGrow: 1, borderRadius: radius.md, borderWidth: 1, borderColor: colours.border, backgroundColor: 'rgba(255,255,255,0.018)', padding: 14 },
  qualityActive: { borderColor: colours.violetBright, backgroundColor: 'rgba(157,92,255,0.12)' },
  qualityTitle: { ...typography.overline, color: colours.textMuted },
  qualityTitleActive: { color: colours.violetBright },
  qualityBody: { ...typography.caption, color: colours.textMuted, marginTop: 3 },
  themeGrid: { gap: 9 },
  themeCard: { minHeight: 76, borderRadius: radius.lg, borderWidth: 1, borderColor: colours.border, flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, overflow: 'hidden' },
  themeOrbit: { width: 54, height: 54, borderRadius: 27, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  themeOrb: { width: 38, height: 38, borderRadius: 19 },
  orbitStar: { position: 'absolute', right: 7, top: 4, width: 4, height: 4, borderRadius: 2 },
  themeTitle: { ...typography.bodyStrong, color: colours.text },
  themeBody: { ...typography.caption, color: colours.textMuted, marginTop: 2 },
  infoRow: { flexDirection: 'row', gap: 13, padding: 18 },
  protectionCard:{borderTopWidth:1,borderColor:colours.border,paddingTop:12,gap:8},
  backupActions: { padding: 16, paddingTop: 0, gap: 9 },
  backupNote: { ...typography.caption, color: colours.textMuted, lineHeight: 18, marginTop: 4 },
  testerWrap: { padding: 16, gap: 10 },
  testerBody: { ...typography.caption, color: colours.textMuted, lineHeight: 18, marginBottom: 2 },
  dangerButton: { minHeight: 54, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,107,125,0.32)', backgroundColor: 'rgba(255,107,125,0.06)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  dangerText: { ...typography.bodyStrong, color: colours.danger },
  boundary: { ...typography.body, color: colours.textMuted, padding: 20, lineHeight: 26 },
  footer: { ...typography.caption, color: colours.textFaint, textAlign: 'center', marginTop: 28, marginBottom: 10 },
});
