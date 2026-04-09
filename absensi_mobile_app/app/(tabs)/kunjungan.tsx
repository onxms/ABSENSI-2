import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, SafeAreaView, Dimensions, Platform, Modal, Image, Alert, KeyboardAvoidingView, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system';
import { StorageAccessFramework, readAsStringAsync, writeAsStringAsync } from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { API_URL } from '@/constants/Config';
import { useSecurity } from '@/hooks/useSecurity';
import { format, parseISO } from 'date-fns';
import { id as localeID } from 'date-fns/locale/id';
import { CameraWatermark } from '@/components/CameraWatermark';

const { width, height } = Dimensions.get('window');

const VisitCard = ({ id, title, person, role, time, location, status, type, photos, onEdit, onDelete, onDownload, latitude, longitude, additionalStaff }: any) => {
  const getFlattenedPhotos = () => {
    if (Array.isArray(photos)) return photos;
    if (photos && typeof photos === 'object') {
      let all: string[] = [];
      if (Array.isArray(photos.masuk)) all = [...all, ...photos.masuk];
      if (Array.isArray(photos.keluar)) all = [...all, ...photos.keluar];
      if (Array.isArray(photos.documents)) {
        photos.documents.forEach((doc: any) => {
          Object.values(doc).forEach((arr: any) => {
            if (Array.isArray(arr)) all = [...all, ...arr];
          });
        });
      }
      return all;
    }
    return [];
  };

  const flattenedPhotos = getFlattenedPhotos();
  const hasPhotos = flattenedPhotos.length > 0;
  const isUpcoming = status === 'UPCOMING';
  
  return (
    <View className="bg-white rounded-[2rem] p-6 mb-5 shadow-sm border border-slate-100 overflow-hidden relative">
      <TouchableOpacity 
        onPress={() => onDelete(id)}
        className="absolute top-4 right-4 w-10 h-10 bg-rose-50 rounded-full items-center justify-center z-10 border border-rose-100 active:scale-90"
      >
         <Ionicons name="close" size={20} color="#e11d48" />
      </TouchableOpacity>

      <View className="flex-row justify-between items-start mb-4 pr-10">
        <View className="flex-row items-center gap-4">
          <View className={`w-12 h-12 rounded-2xl ${type === 'office' ? 'bg-blue-50' : 'bg-orange-50'} items-center justify-center`}>
            <MaterialIcons 
              name={type === 'office' ? "business" : "storefront"} 
              size={24} 
              color={type === 'office' ? "#3b82f6" : "#f97316"} 
            />
          </View>
          <View className="flex-1">
            <Text className="text-base font-black text-slate-800 tracking-tight" numberOfLines={1}>{title}</Text>
            <Text className="text-xs font-bold text-slate-400 mt-0.5" numberOfLines={1}>
              {person} — {role} {additionalStaff ? `& ${additionalStaff}` : ''}
            </Text>
          </View>
        </View>
      </View>

      <View className={`px-3 py-1 rounded-full self-start mb-4 ${isUpcoming ? 'bg-slate-100' : 'bg-blue-50'}`}>
        <Text className={`text-[9px] font-black uppercase tracking-widest ${isUpcoming ? 'text-slate-400' : 'text-blue-600'}`}>
          {status}
        </Text>
      </View>

      {hasPhotos && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          {flattenedPhotos.map((url: string, i: number) => (
             <Image key={i} source={{ uri: `${API_URL.replace('/api', '')}${url}` }} className="w-20 h-20 rounded-xl mr-2 bg-slate-100" />
          ))}
        </ScrollView>
      )}

      <View className="bg-slate-50/80 rounded-[1.5rem] p-4 gap-y-3 px-5 mb-4">
        <View className="flex-row justify-between items-center">
            <View className="flex-row items-center gap-2.5">
              <Ionicons name={isUpcoming ? "calendar-outline" : "time-outline"} size={16} color="#64748b" />
              <Text className="text-[11px] font-black text-slate-500 uppercase tracking-tight">{time}</Text>
            </View>
            <View className="flex-row items-center gap-1.5 flex-1 justify-end">
              <Ionicons name="person-circle-outline" size={14} color="#64748b" />
              <Text className="text-[11px] font-black text-slate-500 uppercase tracking-tight" numberOfLines={1}>
                {role} {additionalStaff ? `+ ${additionalStaff.split(',').length}` : ''}
              </Text>
            </View>
        </View>
        {latitude && longitude && (
           <View className="flex-row items-center gap-1.5">
              <Ionicons name="location-outline" size={14} color="#64748b" />
              <Text className="text-[10px] font-bold text-slate-400">GPS: {latitude.toFixed(6)}, {longitude.toFixed(6)}</Text>
           </View>
        )}
      </View>

      <View className="flex-row gap-3 pt-4 border-t border-slate-50">
         <TouchableOpacity 
           onPress={() => onEdit(id)}
           className="flex-1 py-3 bg-indigo-50 rounded-2xl flex-row items-center justify-center gap-2 border border-indigo-100"
         >
            <Feather name="edit-3" size={14} color="#4f46e5" />
            <Text className="text-[11px] font-black text-indigo-600 uppercase tracking-widest">EDIT</Text>
         </TouchableOpacity>
         <TouchableOpacity 
           onPress={() => onDownload(id)}
           className="flex-1 py-3 bg-blue-600 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm shadow-blue-600/20"
         >
            <Ionicons name="download-outline" size={14} color="white" />
            <Text className="text-[11px] font-black text-white uppercase tracking-widest">DOWNLOAD</Text>
         </TouchableOpacity>
      </View>
    </View>
  );
};

interface DocumentSet {
  perangkat: string[];
  cek: string[];
  perbaikan: string[];
  progres: string[];
  hasil: string[];
  [key: string]: string[];
}

interface VisitPhotosState {
  masuk: string[];
  keluar: string[];
  documents: DocumentSet[];
}

export default function KunjunganScreen() {
  const { getDeviceId } = useSecurity();
  const statusBarHeight = Platform.OS === 'android' ? Constants.statusBarHeight : 0;
  
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [visits, setVisits] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  
  const [visitPhotos, setVisitPhotos] = useState<VisitPhotosState>({
    masuk: [],
    keluar: [],
    documents: [{ perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] }]
  });

  const [formData, setFormData] = useState({
    instansi: '',
    pic: '',
    kegiatan: '',
    kendala: '',
    penyelesaian: '',
    latitude: null as number | null,
    longitude: null as number | null,
    locationName: '',
    additionalStaff: ''
  });

  const [cameraVisible, setCameraVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [activeDocIdx, setActiveDocIdx] = useState<number | undefined>(undefined);
  
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerUri, setViewerUri] = useState<string | null>(null);

  const fetchVisits = useCallback(async () => {
    try {
      const deviceId = await getDeviceId();
      const userRes = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(deviceId!)}`);
      const userData = await userRes.json();
      
      if (!userData.registered) return;
      setUserName(userData.user.name);

      const res = await fetch(`${API_URL}/visit?userId=${userData.user.id}`);
      const data = await res.json();
      setVisits(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchVisits();
  }, [fetchVisits]);

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Mohon izinkan akses lokasi untuk laporan kunjungan.');
        return;
      }

      let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      
      let name = 'Lokasi Terdeteksi';
      try {
        const address = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude
        });
        
        if (address.length > 0) {
          const item = address[0];
          name = [item.street, item.city].filter(Boolean).join(', ') || item.region || 'Lokasi Terdedeksi';
        }
      } catch (geoErr) {
        console.log('Geocode error:', geoErr);
      }

      setFormData(prev => ({ 
        ...prev, 
        latitude: loc.coords.latitude, 
        longitude: loc.coords.longitude,
        locationName: name
      }));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (modalVisible && !editingId) {
       getCurrentLocation();
    }
  }, [modalVisible, editingId]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchVisits();
  };

  const onCameraCapture = (uri: string) => {
    const cat = activeCategory;
    const docIndex = activeDocIdx;
    
    if (cat === 'masuk') {
      setVisitPhotos(prev => ({ ...prev, masuk: [...prev.masuk, uri] }));
    } else if (cat === 'keluar') {
      setVisitPhotos(prev => ({ ...prev, keluar: [...prev.keluar, uri] }));
    } else {
      setVisitPhotos(prev => {
         const newDocs = [...prev.documents];
         newDocs[docIndex!] = {
            ...newDocs[docIndex!],
            [cat]: [...(newDocs[docIndex!][cat] || []), uri]
         };
         return { ...prev, documents: newDocs };
      });
    }
    setCameraVisible(false);
  };

  const pickImageForCategory = async (cat: string, docIndex?: number) => {
    setActiveCategory(cat);
    setActiveDocIdx(docIndex);
    setCameraVisible(true);
  };

  const removePhotoFromCategory = (cat: string, index: number, docIndex?: number) => {
    if (cat === 'masuk') {
      setVisitPhotos(prev => ({ ...prev, masuk: prev.masuk.filter((_, i) => i !== index) }));
    } else if (cat === 'keluar') {
      setVisitPhotos(prev => ({ ...prev, keluar: prev.keluar.filter((_, i) => i !== index) }));
    } else {
      setVisitPhotos(prev => {
         const newDocs = [...prev.documents];
         newDocs[docIndex!] = {
            ...newDocs[docIndex!],
            [cat]: newDocs[docIndex!][cat].filter((_: any, i: number) => i !== index)
         };
         return { ...prev, documents: newDocs };
      });
    }
  };

  const addNewDocumentSet = () => {
    setVisitPhotos(prev => ({
      ...prev,
      documents: [...prev.documents, { perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] }]
    }));
  };

  const removeDocumentSet = (idx: number) => {
    if (visitPhotos.documents.length <= 1) return;
    setVisitPhotos(prev => ({
      ...prev,
      documents: prev.documents.filter((_, i) => i !== idx)
    }));
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Hapus Laporan',
      'Apakah Anda yakin ingin menghapus laporan kunjungan ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'Hapus', 
          style: 'destructive',
          onPress: async () => {
             try {
                const res = await fetch(`${API_URL}/visit/${id}`, { method: 'DELETE' });
                if (res.ok) {
                   setVisits(prev => prev.filter(v => v.id !== id));
                }
             } catch (e) {
                Alert.alert('Gagal', 'Terjadi kesalahan sistem.');
             }
          }
        }
      ]
    );
  };

  const handleDownload = async (id: string) => {
    const visit = visits.find(v => v.id === id);
    if (!visit) return;

    setSubmitting(true);
    try {
      let locationName = 'Wilayah Operasional';
      if (visit.latitude && visit.longitude) {
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${visit.latitude}&lon=${visit.longitude}&zoom=10`,
            {
              headers: {
                'User-Agent': 'NUSTECH-Attendance-App/1.0',
              },
            }
          );
          
          if (response.ok) {
            const data = await response.json();
            if (data.address) {
              const city = data.address.city || data.address.town || data.address.village || data.address.county || '';
              const state = data.address.state || '';
              locationName = city && state ? `${city}, ${state}` : city || state || 'Wilayah Operasional';
            }
          }
        } catch (error) {
          console.log('Geocoding log:', error);
        }
      }

      const photoData: VisitPhotosState = JSON.parse(visit.photos || '{}');
      const baseUrl = API_URL.replace('/api', '');
      
      let allPhotos: string[] = [];
      if (Array.isArray(photoData.masuk)) allPhotos = [...allPhotos, ...photoData.masuk];
      if (Array.isArray(photoData.keluar)) allPhotos = [...allPhotos, ...photoData.keluar];
      if (Array.isArray(photoData.documents)) {
        photoData.documents.forEach(doc => {
          Object.values(doc).forEach(photosArr => {
            if (Array.isArray(photosArr)) allPhotos = [...allPhotos, ...photosArr];
          });
        });
      }

      const photoHtml = allPhotos.map((p: string) => `<div class="photo-card"><img src="${baseUrl}${p}" /></div>`).join('');
      const additionalStaffArr = visit.additionalStaff ? visit.additionalStaff.split(',') : [];
      const formattedDate = format(parseISO(visit.createdAt), 'iiii, dd MMMM yyyy', { locale: localeID });
      const formattedTime = format(parseISO(visit.createdAt), 'HH:mm');

      const html = `
        <html>
          <head>
            <style>
              @page { size: A4; margin: 10mm; }
              * { box-sizing: border-box; }
              body { 
                font-family: 'serif'; 
                color: #000; 
                line-height: 1.4;
                margin: 0;
                padding: 0;
                font-size: 13px;
              }
              .page-content {
                width: 100%;
                max-width: 190mm;
                margin: 0 auto;
                padding: 5mm;
              }
              .page-break { page-break-after: always; }
              
              /* Header Section */
              .ba-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 2px double #000;
                padding-bottom: 10px;
                margin-bottom: 20px;
              }
              
              .ba-title-area { text-align: center; margin-bottom: 20px; }
              .ba-title { font-size: 18px; font-weight: bold; text-decoration: underline; margin: 0; }
              .ba-number { font-size: 12px; margin-top: 5px; }

              .ba-preamble { margin-bottom: 20px; text-align: justify; }
              
              /* Table */
              .ba-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
              .ba-table th, .ba-table td { border: 1px solid #000; padding: 10px; text-align: left; vertical-align: top; }
              .ba-table th { background-color: #f3f4f6; width: 28%; font-weight: bold; }

              .section-label { font-size: 13px; font-weight: bold; margin-bottom: 8px; text-transform: uppercase; border-bottom: 1px solid #000; padding-bottom: 3px; }
              .content-box { padding: 12px; border: 1px solid #ccc; border-radius: 4px; margin-bottom: 20px; min-height: 80px; background: #fafafa; }
              
              /* Photos Grid */
              .photos-container {
                display: grid;
                grid-template-cols: repeat(2, 1fr);
                gap: 10px;
                margin-bottom: 30px;
              }
              .photo-card { border: 1px solid #000; break-inside: avoid; background: #eee; height: 180px; display: flex; align-items: center; justify-content: center; }
              .photo-card img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
              
              /* Signature area */
              .signature-area {
                margin-top: 40px;
                display: flex;
                justify-content: space-between;
                text-align: center;
              }
              .sig-block { width: 45%; }
              .sig-title { font-weight: bold; margin-bottom: 70px; }
              .sig-name { font-weight: bold; text-decoration: underline; }
              .sig-role { font-size: 11px; }

              .footer-info {
                margin-top: 30px;
                font-size: 9px;
                color: #64748b;
                text-align: center;
              }
              .page-indicator { text-align: right; font-size: 10px; color: #94a3b8; margin-top: 10px; }
            </style>
          </head>
          <body>
            <div class="page-content page-break">
              <div class="ba-header" style="display: flex; align-items: center; gap: 10px; border-bottom: 2px double #000; padding-bottom: 10px; margin-bottom: 20px;">
                <img 
                  src="https://mns.nustech.co.id/assets/img/logonustech.png" 
                  alt="Logo" 
                  style="height: 40px; width: auto; object-fit: contain;"
                />
                <span style="font-family: sans-serif; font-size: 28px; font-weight: 900; color: #2563eb; letter-spacing: -0.05em;">NUSTECH</span>
              </div>

              <div class="ba-title-area">
                <h1 class="ba-title">BERITA ACARA KUNJUNGAN LAPANGAN</h1>
                <p class="ba-number">Nomor: ${visit.userId.slice(0, 4)}/BA-TECH/${new Date().getFullYear()}/${visit.id.slice(-6).toUpperCase()}</p>
              </div>

              <div class="ba-preamble">
                Pada hari ini <strong>${formattedDate}</strong>, telah dilakukan kunjungan lapangan dan pekerjaan teknis oleh tim <strong>PT. NUANSA TEKNOLOGI NUSANTARA</strong> pada lokasi pelanggan dengan rincian sebagai berikut:
              </div>

              <table class="ba-table">
                <tr>
                  <th>Instansi / Pelanggan</th>
                  <td><strong>${visit.instansi.toUpperCase()}</strong></td>
                </tr>
                <tr>
                  <th>PIC / Pendamping</th>
                  <td>${visit.pic}</td>
                </tr>
                <tr>
                  <th>Lokasi Kunjungan</th>
                  <td>${locationName.toUpperCase()}</td>
                </tr>
                <tr>
                  <th>Waktu Pelaksanaan</th>
                  <td>${formattedTime} WITA (Selesai)</td>
                </tr>
                <tr>
                  <th>Tim NUSTECH</th>
                  <td>
                    1. ${visit.user?.name}<br/>
                    ${additionalStaffArr.map((name: string, i: number) => `${i+2}. ${name.trim()}`).join('<br/>')}
                  </td>
                </tr>
              </table>

              <div class="section-label">Aktivitas & Pekerjaan</div>
              <div class="content-box">${visit.kegiatan}</div>

              <div class="section-label">Hasil & Rekomendasi</div>
              <div class="content-box">
                <strong>Status Pekerjaan:</strong> SELESAI / TUNTAS<br/>
                <strong>Hasil Akhir:</strong> ${visit.penyelesaian || 'Selesai sesuai rencana.'}<br/>
                <strong>Catatan/Kendala:</strong> ${visit.kendala ? visit.kendala : 'NIHIL'}
              </div>
              
              <div class="page-indicator">Halaman 1 dari 2</div>
            </div>

            <div class="page-content">
              <div class="section-label">Lampiran Dokumentasi Lapangan</div>
              <div class="photos-container">
                ${photoHtml || '<div class="photo-card" style="grid-column: span 2;">Tidak ada dokumentasi foto.</div>'}
              </div>

              <div class="ba-preamble">
                Demikian Berita Acara ini dibuat dengan sebenar-benarnya untuk digunakan sebagaimana mestinya. Seluruh pekerjaan telah diperiksa and disetujui oleh pihak pelanggan tanpa ada keberatan di kemudian hari.
              </div>

              <div class="signature-area">
                <div class="sig-block">
                  <p class="sig-title">Pihak Pertama (NUSTECH),</p>
                  <p class="sig-name">${visit.user?.name?.toUpperCase()}</p>
                  <p class="sig-role">Field Engineer</p>
                </div>
                <div class="sig-block">
                  <p class="sig-title">Pihak Kedua (Pelanggan),</p>
                  <p class="sig-name">${visit.pic?.toUpperCase()}</p>
                  <p class="sig-role">PIC Lapangan</p>
                </div>
              </div>

              <div class="footer-info">
                Verified Digital Report ID: ${visit.id.toUpperCase()}<br/>
                PT. NUANSA TEKNOLOGI NUSANTARA - Digital Service System
              </div>
              
              <div class="page-indicator">Halaman 2 dari 2</div>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      const dateStr = format(parseISO(visit.createdAt), 'dd-MM-yyyy');
      const safeLocation = locationName.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
      const filename = `Laporan_Kunjungan_${safeLocation}_${dateStr}.pdf`;
      
      if (Platform.OS === 'android') {
        try {
          const permissions = await StorageAccessFramework.requestDirectoryPermissionsAsync();
          if (permissions.granted) {
            const base64 = await readAsStringAsync(uri, { encoding: 'base64' });
            const newUri = await StorageAccessFramework.createFileAsync(permissions.directoryUri, filename, 'application/pdf');
            await writeAsStringAsync(newUri, base64, { encoding: 'base64' });
            Alert.alert('Berhasil Download', `File laporan telah disimpan.`);
          } else {
            await Sharing.shareAsync(uri);
          }
        } catch (e) {
          console.log('Download error:', e);
          await Sharing.shareAsync(uri);
        }
      } else {
        await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', dialogTitle: 'Simpan Laporan PDF' });
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Gagal', 'Terjadi kesalahan saat mengunduh laporan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (id: string) => {
    const visit = visits.find(v => v.id === id);
    if (visit) {
      setFormData({
        instansi: visit.instansi,
        pic: visit.pic,
        kegiatan: visit.kegiatan,
        kendala: visit.kendala || '',
        penyelesaian: visit.penyelesaian || '',
        latitude: visit.latitude,
        longitude: visit.longitude,
        locationName: 'Lokasi Tersimpan',
        additionalStaff: visit.additionalStaff || ''
      });
      setEditingId(id);
      try {
        const parsed = JSON.parse(visit.photos || '{}');
        if (parsed.documents) {
          setVisitPhotos(parsed);
        } else {
          // Migration from old flat category structure
          setVisitPhotos({
            masuk: parsed.masuk || [],
            keluar: parsed.keluar || [],
            documents: [{
              perangkat: parsed.perangkat || [],
              cek: parsed.cek || [],
              perbaikan: parsed.perbaikan || [],
              progres: parsed.progres || [],
              hasil: parsed.hasil || []
            }]
          });
        }
      } catch {
        setVisitPhotos({ 
          masuk: [], 
          keluar: [],
          documents: [{ perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] }] 
        });
      }
      setModalVisible(true);
    }
  };

  const handleSubmit = async () => {
    if (!formData.instansi || !formData.pic || !formData.kegiatan) {
      Alert.alert('Gagal', 'Mohon isi setidaknya Nama Instansi, PIC, dan Kegiatan.');
      return;
    }
    setSubmitting(true);
    try {
      const fData = new FormData();
      fData.append('instansi', formData.instansi);
      fData.append('pic', formData.pic);
      fData.append('kegiatan', formData.kegiatan);
      fData.append('kendala', formData.kendala);
      fData.append('penyelesaian', formData.penyelesaian);
      if (formData.latitude) fData.append('latitude', formData.latitude.toString());
      if (formData.longitude) fData.append('longitude', formData.longitude.toString());
      if (formData.additionalStaff) fData.append('additionalStaff', formData.additionalStaff);

      // Send full structured JSON
      fData.append('photoStructure', JSON.stringify(visitPhotos));
      
      // Also send raw files for processing
      visitPhotos.masuk.forEach((uri, i) => {
        const filename = uri.split('/').pop() || `masuk_${i}.jpg`;
        fData.append('photos_masuk', { uri, name: filename, type: 'image/jpeg' } as any);
      });
      
      visitPhotos.keluar.forEach((uri, i) => {
        const filename = uri.split('/').pop() || `keluar_${i}.jpg`;
        fData.append('photos_keluar', { uri, name: filename, type: 'image/jpeg' } as any);
      });

      visitPhotos.documents.forEach((doc, docIdx) => {
        Object.entries(doc).forEach(([cat, uris]) => {
          (uris as string[]).forEach((uri, i) => {
             const filename = uri.split('/').pop() || `${cat}_${docIdx}_${i}.jpg`;
             fData.append(`photos_${cat}_${docIdx}`, { uri, name: filename, type: 'image/jpeg' } as any);
          });
        });
      });

      if (editingId) {
        const res = await fetch(`${API_URL}/visit/${editingId}`, {
          method: 'PATCH',
          body: fData,
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (res.ok) {
          setModalVisible(false);
          setEditingId(null);
          setFormData({ instansi: '', pic: '', kegiatan: '', kendala: '', penyelesaian: '', latitude: null, longitude: null, locationName: '', additionalStaff: '' });
          setVisitPhotos({ masuk: [], keluar: [], documents: [{ perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] }] });
          fetchVisits();
          setTimeout(() => Alert.alert('Berhasil', 'Laporan telah diperbarui.'), 500);
        } else {
          Alert.alert('Gagal', 'Terjadi kesalahan saat memperbarui.');
        }
      } else {
        const deviceId = await getDeviceId();
        const userRes = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(deviceId!)}`);
        const userData = await userRes.json();
        fData.append('userId', userData.user.id);

        const res = await fetch(`${API_URL}/visit`, {
          method: 'POST',
          body: fData,
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (res.ok) {
          setModalVisible(false);
          setFormData({ instansi: '', pic: '', kegiatan: '', kendala: '', penyelesaian: '', latitude: null, longitude: null, locationName: '', additionalStaff: '' });
          setVisitPhotos({ masuk: [], keluar: [], documents: [{ perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] }] });
          fetchVisits();
          setTimeout(() => Alert.alert('Berhasil', 'Laporan kunjungan telah diunggah.'), 500);
        } else {
          Alert.alert('Gagal', 'Terjadi kesalahan saat mengunggah.');
        }
      }
    } catch (e) {
      Alert.alert('Error', 'Gagal menghubungi server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fbff]">
      <ScrollView 
        className="flex-1" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: statusBarHeight + 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View className="px-6 mb-8 mt-4 flex-row justify-between items-center">
          <View>
            <Text className="text-2xl font-black text-slate-800 tracking-tight uppercase">DAFTAR KUNJUNGAN</Text>
            <View className="w-12 h-1.5 bg-blue-600 rounded-full mt-2" />
          </View>
          <TouchableOpacity 
            onPress={() => { 
                setEditingId(null); 
                setFormData({instansi:'', pic:'', kegiatan:'', kendala:'', penyelesaian:'', latitude: null, longitude: null, locationName: '', additionalStaff: ''}); 
                setVisitPhotos({masuk:[], keluar:[], documents: [{ perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] }]}); 
                setModalVisible(true); 
            }}
            className="w-12 h-12 bg-[#0040a1] rounded-2xl items-center justify-center shadow-lg shadow-blue-900/10 active:scale-95"
          >
            <Ionicons name="add" size={24} color="white" />
          </TouchableOpacity>
        </View>

        <View className="px-6 mb-20">
          {loading ? (
             <ActivityIndicator size="large" color="#0040a1" className="mt-10" />
          ) : visits.length === 0 ? (
             <View className="items-center justify-center py-20 bg-white rounded-[2rem] border border-slate-100 border-dashed">
                <Ionicons name="documents-outline" size={48} color="#cbd5e1" />
                <Text className="text-slate-400 font-bold mt-4">Belum ada laporan kunjungan</Text>
             </View>
          ) : (
            visits.map((visit) => (
              <VisitCard 
                key={visit.id}
                id={visit.id}
                type="office"
                title={visit.instansi}
                person={visit.pic}
                role={visit.user?.name || 'Staff'}
                status="COMPLETED"
                time={format(parseISO(visit.createdAt), 'HH:mm • d MMM yyyy', { locale: localeID })}
                photos={JSON.parse(visit.photos || '[]')}
                latitude={visit.latitude}
                longitude={visit.longitude}
                additionalStaff={visit.additionalStaff}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onDownload={handleDownload}
              />
            ))
          )}
        </View>
      </ScrollView>

      {submitting && (
        <View className="absolute inset-0 bg-white/60 items-center justify-center z-[100]">
           <ActivityIndicator size="large" color="#0040a1" />
           <Text className="text-slate-800 font-black mt-4 uppercase tracking-[0.2em]">Memproses...</Text>
        </View>
      )}

      <Modal 
        visible={viewerVisible} 
        transparent={false} 
        animationType="fade"
        supportedOrientations={['portrait', 'portrait-upside-down', 'landscape', 'landscape-left', 'landscape-right']}
      >
        <View className="flex-1 bg-black justify-center">
           <Image source={{ uri: viewerUri || '' }} className="w-full h-full" resizeMode="contain" />
           <TouchableOpacity 
            onPress={() => setViewerVisible(false)}
            className="absolute top-12 right-6 w-12 h-12 bg-white/20 rounded-full items-center justify-center"
           >
              <Ionicons name="close" size={28} color="white" />
           </TouchableOpacity>
           {viewerUri && (
             <View className="absolute bottom-12 left-0 right-0 items-center">
                <Text className="text-white/60 text-xs font-bold italic">Full Resolution View</Text>
             </View>
           )}
        </View>
      </Modal>

      <CameraWatermark 
        isVisible={cameraVisible}
        onClose={() => setCameraVisible(false)}
        onCapture={onCameraCapture}
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 bg-slate-900/60 justify-end"
        >
          <View className="bg-white rounded-t-[3.5rem] h-[90%] shadow-2xl">
            <View className="w-12 h-1.5 bg-slate-200 rounded-full self-center mt-4 mb-2" />
            
            <View className="flex-row justify-between items-center px-8 py-4 border-b border-slate-50">
               <View>
                  <Text className="text-xl font-black text-slate-800 uppercase tracking-tighter">
                     {editingId ? 'Edit Laporan' : 'Form Kunjungan Baru'}
                  </Text>
               </View>
               <TouchableOpacity onPress={() => setModalVisible(false)} className="p-2">
                  <Ionicons name="close-circle" size={28} color="#cbd5e1" />
               </TouchableOpacity>
            </View>

            <ScrollView className="flex-1 px-8 pt-6" showsVerticalScrollIndicator={false}>
              <View className="mb-6">
                <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">Teknisi Pelaksana</Text>
                
                <View className="bg-slate-100/50 rounded-t-2xl border border-slate-200 flex-row items-center px-4 h-14">
                  <Ionicons name="people-outline" size={20} color="#94a3b8" />
                  <Text className="flex-1 ml-3 font-black text-slate-500">{userName}</Text>
                  <Feather name="lock" size={14} color="#cbd5e1" />
                </View>

                <View className="bg-slate-50 rounded-b-2xl border-x border-b border-slate-200 flex-row items-center px-4 h-14">
                  <MaterialIcons name="group-add" size={20} color="#3b82f6" />
                  <TextInput 
                    className="flex-1 ml-3 font-bold text-slate-700" 
                    placeholder="Nama teknisi lain (pisahkan koma)..."
                    value={formData.additionalStaff}
                    onChangeText={(t) => setFormData({...formData, additionalStaff: t})}
                  />
                </View>
                <Text className="text-[8px] font-bold text-slate-400 mt-2 ml-1 italic">* Contoh: Budiarto, Cahyono</Text>
              </View>

              <View className="mb-8">
                <Text className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 ml-1">Titik Koordinat Lokasi</Text>
                
                <LinearGradient
                  colors={['#f6f9ff', '#f0f4ff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="rounded-[2.5rem] p-6 border border-blue-50 shadow-sm shadow-blue-500/5"
                >
                  <View className="flex-row items-center justify-between mb-5">
                    <View className="flex-row items-center gap-3.5">
                      <View className="w-14 h-14 bg-white rounded-[1.5rem] items-center justify-center shadow-sm border border-slate-50">
                         <Ionicons name="location" size={28} color={formData.latitude ? "#3b82f6" : "#f43f5e"} />
                      </View>
                      <View>
                        <View className="flex-row items-center gap-1.5 mb-1 pr-14">
                           <View className={`w-2 h-2 rounded-full ${formData.latitude ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                           <Text className={`text-[11px] font-black uppercase tracking-tight ${formData.latitude ? 'text-slate-800' : 'text-rose-600'}`} numberOfLines={1}>
                              {formData.latitude ? (formData.locationName || 'GPS Verified') : 'Searching GPS...'}
                           </Text>
                        </View>
                        <Text className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Active Tracking Mode</Text>
                      </View>
                    </View>
                    
                    <TouchableOpacity 
                      onPress={getCurrentLocation}
                      className="w-14 h-14 bg-[#0040a1] rounded-[1.5rem] items-center justify-center shadow-xl shadow-blue-900/20 active:scale-90"
                    >
                      <Ionicons name="refresh" size={24} color="white" />
                    </TouchableOpacity>
                  </View>

                  <View className="flex-row items-center justify-center bg-white/40 py-3 rounded-2xl border border-white">
                     <View className="flex-1 items-center border-r border-slate-200/50">
                        <Text className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Lat</Text>
                        <Text className="text-[11px] font-black text-slate-600">
                           {formData.latitude ? formData.latitude.toFixed(7) : '0.0000000'}
                        </Text>
                     </View>
                     <View className="flex-1 items-center">
                        <Text className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Lng</Text>
                        <Text className="text-[11px] font-black text-slate-600">
                           {formData.longitude ? formData.longitude.toFixed(7) : '0.0000000'}
                        </Text>
                     </View>
                  </View>
                </LinearGradient>
              </View>

              <View className="mb-6">
                <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">Nama Instansi / Perusahaan</Text>
                <View className="bg-slate-50 rounded-2xl border border-slate-100 flex-row items-center px-4 h-14">
                  <MaterialIcons name="business" size={20} color="#94a3b8" />
                  <TextInput 
                    className="flex-1 ml-3 font-bold text-slate-700" 
                    placeholder="Contoh: PT. Maju Jaya"
                    value={formData.instansi}
                    onChangeText={(t) => setFormData({...formData, instansi: t})}
                  />
                </View>
              </View>

              <View className="mb-6">
                <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">Nama PIC Kegiatan</Text>
                <View className="bg-slate-50 rounded-2xl border border-slate-100 flex-row items-center px-4 h-14">
                  <Ionicons name="person-outline" size={20} color="#94a3b8" />
                  <TextInput 
                    className="flex-1 ml-3 font-bold text-slate-700" 
                    placeholder="Nama penanggung jawab..."
                    value={formData.pic}
                    onChangeText={(t) => setFormData({...formData, pic: t})}
                  />
                </View>
              </View>

              <View className="mb-6">
                <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">Kegiatan / Deskripsi</Text>
                <View className="bg-slate-50 rounded-[1.5rem] border border-slate-100 p-4">
                  <TextInput 
                    multiline numberOfLines={4}
                    className="font-bold text-slate-700 text-sm" 
                    placeholder="Apa yang dilakukan selama kunjungan?"
                    style={{ textAlignVertical: 'top', height: 80 }}
                    value={formData.kegiatan}
                    onChangeText={(t) => setFormData({...formData, kegiatan: t})}
                  />
                </View>
              </View>

              <View className="mb-6">
                 <Text className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2.5 ml-1">Kendala / Masalah</Text>
                 <View className="bg-rose-50/30 rounded-2xl border border-rose-100 p-4 h-24">
                    <TextInput multiline className="font-bold text-slate-700 text-[13px]" placeholder="Ada kendala?" value={formData.kendala} onChangeText={(t) => setFormData({...formData, kendala: t})} style={{ textAlignVertical: 'top' }} />
                 </View>
              </View>

              <View className="mb-10">
                <Text className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-6 ml-1">Dokumentasi Pekerjaan</Text>
                
                <View className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm mb-10">
                  <View className="flex-row justify-between items-center mb-4">
                    <View className="flex-row items-center gap-2">
                      <Ionicons name="location-outline" size={18} color="#0040a1" />
                      <Text className="text-sm font-black text-slate-700">Dokumentasi Masuk Lokasi</Text>
                    </View>
                    {visitPhotos.masuk.length > 0 && (
                      <Text className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                         {visitPhotos.masuk.length} FOTO
                      </Text>
                    )}
                  </View>

                  <View className="w-full min-h-[140px] bg-slate-50 rounded-3xl border border-slate-100 p-4 justify-center">
                    {visitPhotos.masuk.length === 0 ? (
                      <TouchableOpacity 
                        onPress={() => pickImageForCategory('masuk')}
                        className="items-center justify-center gap-2 py-4"
                      >
                        <View className="w-16 h-16 bg-white rounded-2xl items-center justify-center shadow-sm border border-slate-100">
                          <Ionicons name="camera" size={32} color="#0040a1" />
                        </View>
                        <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ambil Dokumentasi</Text>
                      </TouchableOpacity>
                    ) : (
                      <View className="flex-row flex-wrap gap-3">
                        {visitPhotos.masuk.map((uri, idx) => (
                          <View key={idx} className="relative">
                            <TouchableOpacity 
                              onPress={() => { setViewerUri(uri); setViewerVisible(true); }}
                              activeOpacity={0.8}
                            >
                              <Image source={{ uri }} className="w-20 h-20 rounded-2xl bg-slate-200" />
                            </TouchableOpacity>
                            <TouchableOpacity 
                              onPress={() => removePhotoFromCategory('masuk', idx)}
                              className="absolute -top-1.5 -right-1.5 bg-rose-500 rounded-full w-6 h-6 items-center justify-center border-2 border-white shadow-sm"
                            >
                              <Ionicons name="close" size={14} color="white" />
                            </TouchableOpacity>
                          </View>
                        ))}
                        <TouchableOpacity 
                          onPress={() => pickImageForCategory('masuk')}
                          className="w-20 h-20 bg-white rounded-2xl border border-dashed border-slate-300 items-center justify-center active:bg-slate-100"
                        >
                          <Ionicons name="add" size={24} color="#64748b" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>

                <View className="flex-row justify-between items-center mb-6 px-1">
                   <Text className="text-xl font-black text-slate-800 uppercase tracking-tighter">DOKUMEN</Text>
                   <TouchableOpacity 
                    onPress={addNewDocumentSet}
                    className="bg-[#0040a1] p-2 px-4 rounded-xl flex-row items-center gap-2"
                   >
                     <Ionicons name="add" size={18} color="white" />
                     <Text className="text-white font-black text-xs uppercase tracking-widest">Tambah</Text>
                   </TouchableOpacity>
                </View>

                {visitPhotos.documents.map((doc, docIdx) => (
                   <View key={docIdx} className="mb-10 bg-slate-50 pb-6 rounded-[2.5rem] border border-slate-100">
                      <View className="flex-row justify-between items-center px-6 py-4">
                         <Text className="text-xs font-black text-slate-400 uppercase tracking-widest">LEMHA DOKUMEN #{docIdx + 1}</Text>
                         {visitPhotos.documents.length > 1 && (
                            <TouchableOpacity onPress={() => removeDocumentSet(docIdx)} className="bg-rose-50 p-2 rounded-lg">
                               <Ionicons name="trash" size={14} color="#e11d48" />
                            </TouchableOpacity>
                         )}
                      </View>
                      
                      <View className="px-6">
                        {[
                          { key: 'perangkat', label: '1. Dokumentasi Perangkat / Alat', icon: 'hardware-chip-outline' },
                          { key: 'cek', label: '2. Dokumentasi Pengecekkan', icon: 'search-outline' },
                          { key: 'perbaikan', label: '3. Dokumentasi Perbaikan', icon: 'build-outline' },
                          { key: 'progres', label: '4. Progres Pengerjaan', icon: 'stats-chart-outline' },
                          { key: 'hasil', label: '5. Dokumentasi Hasil Perbaikan', icon: 'checkmark-done-circle-outline' },
                        ].map((sec) => (
                          <View key={sec.key} className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm mb-4">
                            <View className="flex-row justify-between items-center mb-4">
                              <View className="flex-row items-center gap-2">
                                <Ionicons name={sec.icon as any} size={18} color="#0040a1" />
                                <Text className="text-xs font-black text-slate-700">{sec.label}</Text>
                              </View>
                              {(doc as DocumentSet)[sec.key].length > 0 && (
                                <Text className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                                   {(doc as DocumentSet)[sec.key].length} FOTO
                                </Text>
                              )}
                            </View>

                            <View className="w-full min-h-[100px] bg-slate-50/50 rounded-3xl border border-slate-100 p-3 justify-center">
                               {(doc as DocumentSet)[sec.key].length === 0 ? (
                                 <TouchableOpacity 
                                   onPress={() => pickImageForCategory(sec.key, docIdx)}
                                   className="items-center justify-center gap-1.5 py-4"
                                 >
                                   <Ionicons name="camera" size={24} color="#94a3b8" />
                                   <Text className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Tap untuk Ambil Foto</Text>
                                 </TouchableOpacity>
                               ) : (
                                 <View className="flex-row flex-wrap gap-2">
                                   {(doc as DocumentSet)[sec.key].map((uri: string, idx: number) => (
                                     <View key={idx} className="relative">
                                       <TouchableOpacity 
                                          onPress={() => { setViewerUri(uri); setViewerVisible(true); }}
                                       >
                                          <Image source={{ uri }} className="w-14 h-14 rounded-xl bg-slate-200" />
                                       </TouchableOpacity>
                                       <TouchableOpacity 
                                         onPress={() => removePhotoFromCategory(sec.key, idx, docIdx)}
                                         className="absolute -top-1.5 -right-1.5 bg-rose-500 rounded-full w-5 h-5 items-center justify-center border border-white"
                                       >
                                         <Ionicons name="close" size={12} color="white" />
                                       </TouchableOpacity>
                                     </View>
                                   ))}
                                   <TouchableOpacity 
                                      onPress={() => pickImageForCategory(sec.key, docIdx)}
                                      className="w-14 h-14 bg-white rounded-xl border border-dashed border-slate-300 items-center justify-center"
                                   >
                                      <Ionicons name="add" size={18} color="#94a3b8" />
                                   </TouchableOpacity>
                                 </View>
                               )}
                             </View>
                           </View>
                        ))}
                      </View>
                   </View>
                ))}

                <View className="mb-10">
                   <Text className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2.5 ml-1">Penyelesaian / Solusi Akhir</Text>
                   <View className="bg-emerald-50/30 rounded-[1.5rem] border border-emerald-100 p-5 min-h-[120px]">
                      <TextInput 
                        multiline 
                        className="font-bold text-slate-700 text-sm" 
                        placeholder="Bagaimana hasil akhir dan solusinya?" 
                        value={formData.penyelesaian} 
                        onChangeText={(t) => setFormData({...formData, penyelesaian: t})} 
                        style={{ textAlignVertical: 'top' }} 
                      />
                   </View>
                </View>

                <View className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm mb-10">
                  <View className="flex-row justify-between items-center mb-4">
                    <View className="flex-row items-center gap-2">
                      <Ionicons name="exit-outline" size={18} color="#0040a1" />
                      <Text className="text-sm font-black text-slate-700">Dokumentasi Keluar Lokasi</Text>
                    </View>
                    {visitPhotos.keluar.length > 0 && (
                      <Text className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                         {visitPhotos.keluar.length} FOTO
                      </Text>
                    )}
                  </View>

                  <View className="w-full min-h-[140px] bg-slate-50 rounded-3xl border border-slate-100 p-4 justify-center">
                    {visitPhotos.keluar.length === 0 ? (
                      <TouchableOpacity 
                        onPress={() => pickImageForCategory('keluar')}
                        className="items-center justify-center gap-2 py-4"
                      >
                        <View className="w-16 h-16 bg-white rounded-2xl items-center justify-center shadow-sm border border-slate-100">
                          <Ionicons name="exit-outline" size={32} color="#0040a1" />
                        </View>
                        <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ambil Dokumentasi Keluar</Text>
                      </TouchableOpacity>
                    ) : (
                      <View className="flex-row flex-wrap gap-3">
                        {visitPhotos.keluar.map((uri, idx) => (
                          <View key={idx} className="relative">
                            <TouchableOpacity 
                              onPress={() => { setViewerUri(uri); setViewerVisible(true); }}
                              activeOpacity={0.8}
                            >
                              <Image source={{ uri }} className="w-20 h-20 rounded-2xl bg-slate-200" />
                            </TouchableOpacity>
                            <TouchableOpacity 
                              onPress={() => removePhotoFromCategory('keluar', idx)}
                              className="absolute -top-1.5 -right-1.5 bg-rose-500 rounded-full w-6 h-6 items-center justify-center border-2 border-white shadow-sm"
                            >
                              <Ionicons name="close" size={14} color="white" />
                            </TouchableOpacity>
                          </View>
                        ))}
                        <TouchableOpacity 
                          onPress={() => pickImageForCategory('keluar')}
                          className="w-20 h-20 bg-white rounded-2xl border border-dashed border-slate-300 items-center justify-center active:bg-slate-100"
                        >
                          <Ionicons name="add" size={24} color="#64748b" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              <TouchableOpacity 
                onPress={handleSubmit}
                disabled={submitting}
                className={`w-full py-5 rounded-3xl items-center justify-center mb-20 shadow-xl active:scale-[0.98] ${submitting ? 'bg-slate-400' : 'bg-[#0040a1] shadow-blue-900/30'}`}
              >
                <Text className="text-white font-black uppercase tracking-[0.2em]">
                   {submitting ? 'Mengirim...' : editingId ? 'Simpan Perubahan' : 'Upload Laporan'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
