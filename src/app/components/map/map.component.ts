import { Component, AfterViewInit } from '@angular/core';
import * as L from 'leaflet';
import 'leaflet.markercluster';
import { SheetService } from '../../services/sheet';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-map',
  standalone: true,
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss'],
  imports: [FormsModule],
})
export class MapComponent implements AfterViewInit {

  map!: L.Map;
  markerCluster!: L.MarkerClusterGroup;

  pincodes: string[] = [];
  selectedPin: string = "";

  groupedData: any[] = [];
  filteredData: any[] = [];

  zoomLevel = 11;

  // CUSTOM PIN ICON
  pinIcon = new L.Icon({
    iconUrl: 'assets/push-pin.png',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });

  constructor(private sheetService: SheetService) {}

  ngAfterViewInit(): void {
    this.initMap();
    this.loadPincodes();  // 👈 load dropdown first
    this.fetchData();     // 👈 load map markers after
  }

  initMap() {
    this.map = L.map('map', {
      center: [20.5937, 78.9629],
      zoom: this.zoomLevel
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      minZoom: 4
    }).addTo(this.map);

    // Marker cluster
    this.markerCluster = (L as any).markerClusterGroup();
    this.map.addLayer(this.markerCluster);

    this.map.on("zoomend", () => {
      this.zoomLevel = this.map.getZoom();
    });
  }

  // 👉 Fetch pincodes separately
  loadPincodes() {
    this.sheetService.fetchPincodes().subscribe(res => {
      this.pincodes = res.pincodes || [];
    });
  }

  // 👉 Fetch rows and group by coordinates
  fetchData() {
    this.sheetService.fetchPage(1, 2000).subscribe(res => {
      const rows = res.data || [];
      const grouped: Record<string, any> = {};

      const parseCoords = (gps: string) => {
        if (!gps) return null;
        const cleaned = gps.replace(/[()]/g, "").trim();
        const parts = cleaned.split(",").map(Number);
        if (parts.length !== 2 || parts.some(isNaN)) return null;
        return parts;
      };

      rows.forEach((r: any) => {
        if (!r.start_gps) return;

        const coords = parseCoords(r.start_gps);
        if (!coords) return;

        const pin = String(r.start_area_code || "Unknown").trim();
        const key = `${coords[0]},${coords[1]}`;

        if (!grouped[key]) {
          grouped[key] = {
            coords,
            pincode: pin,
            count: 0,
            samples: []
          };
        }

        grouped[key].count++;
        grouped[key].samples.push(r);
      });

      this.groupedData = Object.values(grouped);
      this.filteredData = this.groupedData;

      this.renderMarkers();
    });
  }

  applyFilter() {
    if (!this.selectedPin) {
      this.filteredData = this.groupedData;
    } else {
      this.filteredData = this.groupedData.filter(
        d => d.pincode === this.selectedPin
      );
    }
    this.renderMarkers();
  }

  // Marker Colors
  getColor(count: number) {
    if (count > 1000) return "darkgreen";
    if (count > 500) return "green";
    if (count > 100) return "orange";
    if (count > 20) return "yellow";
    return "red";
  }

  // Circle Radius
  getRadius(count: number) {
    const base = Math.log(count + 1) * 120;
    const zoomScale = 12 / this.zoomLevel;
    return Math.max(50, Math.min(base * zoomScale, 1500));
  }

  renderMarkers() {
    this.markerCluster.clearLayers();

    // Remove old circles
    this.map.eachLayer((layer: any) => {
      if (layer instanceof L.Circle) layer.remove();
    });

    this.filteredData.forEach(item => {

      // MARKER
      const marker = L.marker(item.coords, { icon: this.pinIcon });

      marker.bindPopup(`
        <b>Pincode:</b> ${item.pincode}<br>
        <b>Lat:</b> ${item.coords[0]}<br>
        <b>Lng:</b> ${item.coords[1]}<br>
        <b>Total Count:</b> ${item.count}<br>
      `);

      this.markerCluster.addLayer(marker);

      // HEAT CIRCLE
      const color = this.getColor(item.count);
      const radius = this.getRadius(item.count);

      L.circle(item.coords, {
        radius,
        color,
        fillColor: color,
        fillOpacity: 0.35
      }).addTo(this.map);
    });
  }
}
