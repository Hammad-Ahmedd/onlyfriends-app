// Free map: official OpenStreetMap tiles (no API key), drawn by Leaflet (bundled) inside a WebView.
// Styled for the OnlyFriends Water-Glass System: Ocean Teal radius ring, Oxblood + Sunny user dot, frosted glass user pills.
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { shortDistance } from '../algorithms/geo';
import { colors, pastelFor } from '../theme';
import { LEAFLET_CSS, LEAFLET_JS } from './leafletAssets';

const HTML = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>${LEAFLET_CSS}</style>
<script>${LEAFLET_JS}</script>
<style>
  html,body,#map{margin:0;padding:0;height:100%;width:100%;background:#E8EEF4}
  body{font-family:-apple-system,Roboto,Segoe UI,sans-serif}
  .leaflet-control-attribution{font-size:9px;background:rgba(255,255,255,.72);border-radius:6px 0 0 0}
  .leaflet-tile-pane{filter:grayscale(.75) brightness(1.06) contrast(.93)}
  .pin{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px;
       background:rgba(255,255,255,.92);border:1.5px solid rgba(255,255,255,.98);
       box-shadow:0 8px 20px rgba(26,10,10,.14);white-space:nowrap}
  .av{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;
      font-weight:700;font-size:12px;overflow:hidden;flex-shrink:0}
  .av img{width:100%;height:100%;object-fit:cover}
  .lbl{font-size:12px;font-weight:700;color:#1A0A0A;font-variant-numeric:tabular-nums}
  .dot{width:7px;height:7px;border-radius:50%;background:#5E9A5B;flex-shrink:0}
  .me-wrap{width:30px;height:30px;border-radius:50%;background:rgba(255,210,90,.88);
           display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(26,10,10,.18)}
  .me{width:14px;height:14px;border-radius:50%;background:#5A0E18;border:2.5px solid #fff}
</style></head><body><div id="map"></div>
<script>
  var map, me, ring, people, crowdLayer;
  function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function post(m){ if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  function init(d){
    map = L.map('map',{zoomControl:false}).setView([d.lat,d.lng],16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    crowdLayer = L.layerGroup().addTo(map);
    people = L.layerGroup().addTo(map);
  }
  window.update = function(d){
    if(!map) init(d);
    var ll=[d.lat,d.lng];
    if(!me){
      me=L.marker(ll,{
        icon:L.divIcon({className:'',html:'<div class="me-wrap"><div class="me"></div></div>',iconSize:[30,30],iconAnchor:[15,15]}),
        zIndexOffset:1000
      }).addTo(map);
    } else me.setLatLng(ll);

    if(!ring){
      ring=L.circle(ll,{radius:d.radius,color:'#106683',weight:2,opacity:.6,fillColor:'#106683',fillOpacity:.08}).addTo(map);
    } else {
      ring.setLatLng(ll);
      ring.setRadius(d.radius);
    }

    crowdLayer.clearLayers();
    (d.crowds||[]).forEach(function(c){
      L.circle([c.lat,c.lng],{radius:c.r,color:'#6B4E00',weight:1.2,opacity:.65,fillColor:'#FFD25A',fillOpacity:.35,interactive:false}).addTo(crowdLayer);
    });

    people.clearLayers();
    (d.people||[]).forEach(function(p){
      var inner = p.avatar ? '<img src="'+esc(p.avatar)+'"/>' : esc(p.initial);
      var liveDot = p.live ? '<span class="dot"></span>' : '';
      var html = '<div class="pin"><div class="av" style="background:'+p.bg+';color:'+p.ink+'">'+inner+'</div>'+liveDot+'<span class="lbl">@'+esc(p.username)+' · '+esc(p.label)+'</span></div>';
      L.marker([p.lat,p.lng],{icon:L.divIcon({className:'',html:html,iconSize:[140,38],iconAnchor:[70,19]})})
        .on('click',function(){post({type:'select',id:p.id});})
        .addTo(people);
    });

    if(d.fit) map.fitBounds(ring.getBounds(),{padding:[32,32]});
  };
  window.recenter = function(){ if(ring) map.fitBounds(ring.getBounds(),{padding:[32,32]}); };
  post({type:'ready'});
</script></body></html>`;

const LeafletMap = forwardRef(function LeafletMap({ lat, lng, radius, people, crowds, onSelect, style }, ref) {
  const web = useRef(null);
  const ready = useRef(false);
  const lastRadius = useRef(null);

  const push = () => {
    if (!ready.current || !web.current || lat == null) return;
    const fit = lastRadius.current !== radius;
    lastRadius.current = radius;
    const data = {
      lat,
      lng,
      radius,
      fit,
      people: (people || []).map((r) => {
        const tone = pastelFor(r.profile.username);
        return {
          id: r.profile.id,
          username: r.profile.username || 'user',
          lat: r.lat,
          lng: r.lng,
          live: r.mode === 'precise',
          label: shortDistance(r.distance, r.mode === 'precise'),
          initial: (r.profile.username || '?').charAt(0).toUpperCase(),
          avatar: r.profile.avatar_url || null,
          bg: tone.bg,
          ink: tone.ink,
        };
      }),
      crowds: crowds || [],
    };
    web.current.injectJavaScript(`window.update(${JSON.stringify(data)}); true;`);
  };

  useEffect(push);

  useImperativeHandle(ref, () => ({
    recenter: () => web.current?.injectJavaScript('window.recenter(); true;'),
  }));

  return (
    <View style={[{ flex: 1, backgroundColor: '#E8EEF4' }, style]}>
      <WebView
        ref={web}
        originWhitelist={['*']}
        source={{ html: HTML, baseUrl: 'https://hammad-ahmed.com/onlyfriends/' }}
        applicationNameForUserAgent="OnlyFriends/1.0 (https://hammad-ahmed.com/onlyfriends)"
        style={{ flex: 1, backgroundColor: '#E8EEF4' }}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        onMessage={(e) => {
          let m;
          try {
            m = JSON.parse(e.nativeEvent.data);
          } catch {
            return;
          }
          if (m.type === 'ready') {
            ready.current = true;
            lastRadius.current = null;
            push();
          } else if (m.type === 'select') {
            onSelect?.(m.id);
          }
        }}
      />
    </View>
  );
});

export default LeafletMap;
