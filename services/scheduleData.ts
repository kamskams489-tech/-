
import type { Line, Trip } from '../types';
import { StationAmenity } from '../types';

// Helper function to convert time string 'HH:MM' to minutes from midnight
const timeToMinutes = (time: string | null): number | null => {
  if (!time) return null;
  try {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  } catch {
    return null;
  }
};

// Helper function to convert minutes from midnight to time string 'HH:MM'
const minutesToTime = (minutes: number | null): string | null => {
  if (minutes === null || isNaN(minutes)) return null;
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.round(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

// Generates a full schedule for a new trip based on a sample trip's timing pattern
const generateNewTimes = (sampleTimes: (string | null)[], newStartTime: string): (string | null)[] => {
  const firstValidTimeIndex = sampleTimes.findIndex(t => t !== null);
  if (firstValidTimeIndex === -1) return sampleTimes.map(() => null);

  const startMinutes = timeToMinutes(sampleTimes[firstValidTimeIndex]);
  if (startMinutes === null) return sampleTimes.map(() => null);

  const offsets = sampleTimes.map(t => {
      const tMinutes = timeToMinutes(t);
      return tMinutes !== null ? tMinutes - startMinutes : null;
  });

  const newStartMinutes = timeToMinutes(newStartTime);
  if (newStartMinutes === null) return sampleTimes.map(() => null);
  
  return offsets.map(offset => {
    if (offset === null) return null;
    return minutesToTime(newStartMinutes + offset);
  });
};

const createTrips = (tripsData: {startTime: string, notes: string}[], sampleTimes: (string | null)[], prefix: string): Trip[] => {
  return tripsData.map((data, index) => ({
    trainNumber: `${prefix}-${100 + index + 1}`,
    notes: data.notes,
    times: generateNewTimes(sampleTimes, data.startTime),
  }));
};

// --- Timing Templates based on realisitic travel times between stations ---
// Alger -> Thenia (Approx 1h 10m)
const algerTheniaTemplate = ['0:00', '0:03', '0:06', '0:10', '0:13', '0:16', '0:20', '0:24', '0:27', '0:32', '0:34', '0:38', '0:43', '0:49', '0:53', '1:00', '1:04', '1:09'];
// Thenia -> Alger
const theniaAlgerTemplate = ['0:00', '0:04', '0:09', '0:15', '0:21', '0:26', '0:29', '0:32', '0:37', '0:40', '0:44', '0:47', '0:50', '0:54', '0:57', '1:00', '1:04', '1:08'];

// Agha -> Oued Aissi (Approx 1h 40m)
const aghaOuedAissiTemplate = ['0:00', '0:07', '0:14', '0:21', '0:26', '0:35', '0:41', '0:46', '0:51', '0:56', '1:04', '1:10', '1:15', '1:19', '1:23', '1:27', '1:32', '1:35'];
// Oued Aissi -> Agha
const ouedAissiAghaTemplate = ['0:00', '0:02', '0:07', '0:11', '0:15', '0:19', '0:24', '0:30', '0:37', '0:43', '0:47', '0:51', '0:53', '0:59', '1:09', '1:15', '1:21', '1:40'];

// Alger -> El Affroun (Approx 1h 10m)
const algerElAffrounTemplate = ['0:00', '0:03', '0:06', '0:10', '0:13', '0:16', '0:21', '0:24', '0:28', '0:33', '0:41', '0:47', '0:53', '1:00', '1:04', '1:09'];
// El Affroun -> Alger
const elAffrounAlgerTemplate = ['0:00', '0:04', '0:08', '0:14', '0:21', '0:27', '0:35', '0:40', '0:44', '0:47', '0:51', '0:54', '0:57', '1:01', '1:04', '1:08'];

// Agha -> Zeralda (Approx 50m)
const aghaZeraldaTemplate = ['0:00', '0:03', '0:06', '0:09', '0:12', '0:16', '0:19', '0:23', '0:28', '0:36', '0:41', '0:44', '0:48'];
// Zeralda -> Agha
const zeraldaAghaTemplate = ['0:00', '0:03', '0:06', '0:11', '0:17', '0:22', '0:26', '0:29', '0:33', '0:36', '0:39', '0:42', '0:46'];

export const trainLines: Line[] = [
  // الخط 1: الجزائر - العفرون (West Line - Very Busy)
  {
    id: 'alger-elaffroun',
    name: 'الجزائر - العفرون',
    color: '#F97316', // Orange
    directions: [
      {
        name: 'الجزائر → العفرون',
        stations: [
            { name: 'الجزائر', lat: 36.776, lon: 3.060, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.RESTROOMS, StationAmenity.ACCESSIBILITY] }, { name: 'آغا', lat: 36.769, lon: 3.060, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.PARKING, StationAmenity.RESTROOMS] }, { name: 'الورشات', lat: 36.762, lon: 3.072 }, { name: 'حسين داي', lat: 36.749, lon: 3.090 },
            { name: 'خروبة', lat: 36.741, lon: 3.107, amenities: [StationAmenity.PARKING] }, { name: 'الحراش', lat: 36.722, lon: 3.132, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.RESTROOMS] }, { name: 'جسر قسنطينة', lat: 36.708, lon: 3.111 }, { name: 'عين النعجة', lat: 36.704, lon: 3.094 },
            { name: 'بابا علي', lat: 36.680, lon: 3.078 }, { name: 'بئر توتة', lat: 36.666, lon: 3.044, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.PARKING] }, { name: 'بوفاريك', lat: 36.571, lon: 2.913, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE] }, { name: 'بني مراد', lat: 36.533, lon: 2.861 },
            { name: 'البليدة', lat: 36.480, lon: 2.825, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.PARKING, StationAmenity.RESTROOMS] }, { name: 'شفة', lat: 36.425, lon: 2.766 }, { name: 'موزاية', lat: 36.467, lon: 2.687 }, { name: 'العفرون', lat: 36.465, lon: 2.628, amenities: [StationAmenity.TICKET_OFFICE] }
        ],
        trips: createTrips([
            // Early Morning
            {startTime: '05:40', notes: '[1]'}, {startTime: '06:10', notes: '[*]'}, {startTime: '06:35', notes: '[1]'}, {startTime: '07:00', notes: '[*]'}, {startTime: '07:20', notes: '[1]'},
            {startTime: '07:45', notes: '[*]'}, {startTime: '08:15', notes: '[1]'}, {startTime: '08:40', notes: '[*]'}, {startTime: '09:10', notes: '[1]'}, {startTime: '09:40', notes: '[*]'},
            // Mid Day
            {startTime: '10:20', notes: '[*]'}, {startTime: '11:00', notes: '[2]'}, {startTime: '11:40', notes: '[1]'}, {startTime: '12:30', notes: '[*]'}, {startTime: '13:10', notes: '[*]'},
            {startTime: '13:50', notes: '[1]'}, {startTime: '14:20', notes: '[*]'}, {startTime: '14:50', notes: '[1]'}, {startTime: '15:20', notes: '[*]'}, {startTime: '15:45', notes: '[1]'},
            // Evening Peak
            {startTime: '16:10', notes: '[*]'}, {startTime: '16:30', notes: '[1]'}, {startTime: '16:50', notes: '[*]'}, {startTime: '17:15', notes: '[1]'}, {startTime: '17:40', notes: '[*]'},
            {startTime: '18:05', notes: '[1]'}, {startTime: '18:30', notes: '[*]'}, {startTime: '19:00', notes: '[*]'}, {startTime: '19:45', notes: '[*]'}, {startTime: '20:30', notes: '[*]'}
        ], algerElAffrounTemplate, 'AE')
      },
      {
        name: 'العفرون → الجزائر',
        stations: [
            { name: 'العفرون', lat: 36.465, lon: 2.628 }, { name: 'موزاية', lat: 36.467, lon: 2.687 }, { name: 'شفة', lat: 36.425, lon: 2.766 }, { name: 'البليدة', lat: 36.480, lon: 2.825 },
            { name: 'بني مراد', lat: 36.533, lon: 2.861 }, { name: 'بوفاريك', lat: 36.571, lon: 2.913 }, { name: 'بئر توتة', lat: 36.666, lon: 3.044 }, { name: 'بابا علي', lat: 36.680, lon: 3.078 },
            { name: 'عين النعجة', lat: 36.704, lon: 3.094 }, { name: 'جسر قسنطينة', lat: 36.708, lon: 3.111 }, { name: 'الحراش', lat: 36.722, lon: 3.132 }, { name: 'خروبة', lat: 36.741, lon: 3.107 },
            { name: 'حسين داي', lat: 36.749, lon: 3.090 }, { name: 'الورشات', lat: 36.762, lon: 3.072 }, { name: 'آغا', lat: 36.769, lon: 3.060 }, { name: 'الجزائر', lat: 36.776, lon: 3.060 }
        ],
        trips: createTrips([
            // Early Morning
            {startTime: '05:40', notes: '[1]'}, {startTime: '06:00', notes: '[*]'}, {startTime: '06:20', notes: '[1]'}, {startTime: '06:40', notes: '[*]'}, {startTime: '07:05', notes: '[1]'},
            {startTime: '07:30', notes: '[*]'}, {startTime: '08:00', notes: '[1]'}, {startTime: '08:25', notes: '[*]'}, {startTime: '09:00', notes: '[*]'}, {startTime: '09:45', notes: '[1]'},
            // Mid Day
            {startTime: '10:30', notes: '[*]'}, {startTime: '11:15', notes: '[2]'}, {startTime: '12:00', notes: '[*]'}, {startTime: '12:45', notes: '[1]'}, {startTime: '13:30', notes: '[*]'},
            {startTime: '14:15', notes: '[*]'}, {startTime: '14:45', notes: '[1]'}, {startTime: '15:15', notes: '[*]'}, {startTime: '15:45', notes: '[1]'}, {startTime: '16:15', notes: '[*]'},
            // Evening
            {startTime: '16:40', notes: '[1]'}, {startTime: '17:10', notes: '[*]'}, {startTime: '17:40', notes: '[1]'}, {startTime: '18:10', notes: '[*]'}, {startTime: '18:40', notes: '[*]'},
            {startTime: '19:15', notes: '[*]'}, {startTime: '20:00', notes: '[*]'}
        ], elAffrounAlgerTemplate, 'EA')
      }
    ]
  },
  // الخط 2: آغا - زرالدة (West Suburban)
  {
    id: 'agha-zeralda',
    name: 'آغا - زرالدة',
    color: '#10B981', // Green
    directions: [
      {
        name: 'آغا → زرالدة',
        stations: [
            { name: 'آغا', lat: 36.769, lon: 3.060 }, { name: 'الورشات', lat: 36.762, lon: 3.072 }, { name: 'حسين داي', lat: 36.749, lon: 3.090 }, { name: 'خروبة', lat: 36.741, lon: 3.107 }, { name: 'الحراش', lat: 36.722, lon: 3.132 },
            { name: 'جسر قسنطينة', lat: 36.708, lon: 3.111 }, { name: 'عين النعجة', lat: 36.704, lon: 3.094 }, { name: 'بابا علي', lat: 36.680, lon: 3.078 }, { name: 'بئر توتة', lat: 36.666, lon: 3.044 },
            { name: 'تسالة المرجة', lat: 36.643, lon: 2.983 }, { name: 'سيدي عبد الله', lat: 36.665, lon: 2.911 }, { name: 'سيدي عبد الله - ج', lat: 36.678, lon: 2.895 }, { name: 'زرالدة', lat: 36.714, lon: 2.846 }
        ],
        trips: createTrips([
            {startTime: '05:40', notes: '[1]'}, {startTime: '06:25', notes: '[*]'}, {startTime: '07:15', notes: '[1]'}, {startTime: '08:05', notes: '[*]'}, {startTime: '08:50', notes: '[1]'},
            {startTime: '09:40', notes: '[*]'}, {startTime: '10:40', notes: '[1]'}, {startTime: '11:40', notes: '[*]'}, {startTime: '12:40', notes: '[1]'}, {startTime: '13:40', notes: '[*]'},
            {startTime: '14:40', notes: '[1]'}, {startTime: '15:40', notes: '[*]'}, {startTime: '16:20', notes: '[1]'}, {startTime: '16:50', notes: '[*]'}, {startTime: '17:20', notes: '[1]'},
            {startTime: '17:50', notes: '[*]'}, {startTime: '18:20', notes: '[1]'}, {startTime: '18:50', notes: '[*]'}, {startTime: '19:30', notes: '[*]'}
        ], aghaZeraldaTemplate, 'AZ')
      },
      {
        name: 'زرالدة → آغا',
        stations: [
            { name: 'زرالدة', lat: 36.714, lon: 2.846 }, { name: 'سيدي عبد الله - ج', lat: 36.678, lon: 2.895 }, { name: 'سيدي عبد الله', lat: 36.665, lon: 2.911 }, { name: 'تسالة المرجة', lat: 36.643, lon: 2.983 },
            { name: 'بئر توتة', lat: 36.666, lon: 3.044 }, { name: 'بابا علي', lat: 36.680, lon: 3.078 }, { name: 'عين النعجة', lat: 36.704, lon: 3.094 }, { name: 'جسر قسنطينة', lat: 36.708, lon: 3.111 },
            { name: 'الحراش', lat: 36.722, lon: 3.132 }, { name: 'خروبة', lat: 36.741, lon: 3.107 }, { name: 'حسين داي', lat: 36.749, lon: 3.090 }, { name: 'الورشات', lat: 36.762, lon: 3.072 }, { name: 'آغا', lat: 36.769, lon: 3.060 }
        ],
        trips: createTrips([
            {startTime: '06:00', notes: '[1]'}, {startTime: '06:45', notes: '[*]'}, {startTime: '07:30', notes: '[1]'}, {startTime: '08:15', notes: '[*]'}, {startTime: '09:00', notes: '[1]'},
            {startTime: '10:00', notes: '[*]'}, {startTime: '11:00', notes: '[1]'}, {startTime: '12:00', notes: '[*]'}, {startTime: '13:00', notes: '[1]'}, {startTime: '14:00', notes: '[*]'},
            {startTime: '15:00', notes: '[1]'}, {startTime: '16:00', notes: '[*]'}, {startTime: '16:30', notes: '[1]'}, {startTime: '17:00', notes: '[*]'}, {startTime: '17:30', notes: '[1]'},
            {startTime: '18:00', notes: '[*]'}, {startTime: '18:30', notes: '[1]'}, {startTime: '19:00', notes: '[*]'}
        ], zeraldaAghaTemplate, 'ZA')
      }
    ]
  },
   // الخط 3: الجزائر - الثنية (East Line - High Frequency)
  {
    id: 'alger-thenia',
    name: 'الجزائر - الثنية',
    color: '#3B82F6', // Blue
    directions: [
      {
        name: 'الجزائر → الثنية',
        stations: [
            { name: 'الجزائر', lat: 36.776, lon: 3.060, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.RESTROOMS, StationAmenity.ACCESSIBILITY] }, { name: 'آغا', lat: 36.769, lon: 3.060, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.PARKING, StationAmenity.RESTROOMS] }, { name: 'الورشات', lat: 36.762, lon: 3.072 }, { name: 'حسين داي', lat: 36.749, lon: 3.090 }, { name: 'خروبة', lat: 36.741, lon: 3.107, amenities: [StationAmenity.PARKING] },
            { name: 'الحراش', lat: 36.722, lon: 3.132, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.RESTROOMS] }, { name: 'وادي السمار', lat: 36.719, lon: 3.151 }, { name: 'باب الزوار', lat: 36.723, lon: 3.179, amenities: [StationAmenity.TICKET_OFFICE] }, { name: 'الدار البيضاء', lat: 36.716, lon: 3.211 },
            { name: 'رويبة', lat: 36.738, lon: 3.284, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.PARKING] }, { name: 'رويبة صناعية', lat: 36.755, lon: 3.300 }, { name: 'رغاية صناعية', lat: 36.755, lon: 3.333 }, { name: 'رغاية', lat: 36.745, lon: 3.344, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.PARKING] },
            { name: 'بودواو', lat: 36.732, lon: 3.411 }, { name: 'قورصو', lat: 36.758, lon: 3.447 }, { name: 'بومرداس', lat: 36.764, lon: 3.475, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.PARKING, StationAmenity.RESTROOMS, StationAmenity.ACCESSIBILITY] }, { name: 'تيجلابين', lat: 36.741, lon: 3.541 }, { name: 'الثنية', lat: 36.725, lon: 3.555, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.PARKING] }
        ],
        trips: createTrips([
            {startTime: '05:30', notes: '[1]'}, {startTime: '05:50', notes: '[*]'}, {startTime: '06:10', notes: '[1]'}, {startTime: '06:30', notes: '[*]'}, {startTime: '06:50', notes: '[1]'},
            {startTime: '07:10', notes: '[*]'}, {startTime: '07:30', notes: '[1]'}, {startTime: '07:50', notes: '[*]'}, {startTime: '08:15', notes: '[1]'}, {startTime: '08:45', notes: '[*]'},
            {startTime: '09:20', notes: '[*]'}, {startTime: '10:00', notes: '[*]'}, {startTime: '10:40', notes: '[*]'}, {startTime: '11:30', notes: '[*]'}, {startTime: '12:15', notes: '[*]'},
            {startTime: '13:00', notes: '[*]'}, {startTime: '13:45', notes: '[*]'}, {startTime: '14:30', notes: '[*]'}, {startTime: '15:00', notes: '[1]'}, {startTime: '15:30', notes: '[*]'},
            {startTime: '16:00', notes: '[1]'}, {startTime: '16:20', notes: '[*]'}, {startTime: '16:40', notes: '[1]'}, {startTime: '17:00', notes: '[*]'}, {startTime: '17:20', notes: '[1]'},
            {startTime: '17:45', notes: '[*]'}, {startTime: '18:10', notes: '[1]'}, {startTime: '18:40', notes: '[*]'}, {startTime: '19:20', notes: '[*]'}, {startTime: '20:15', notes: '[*]'}
        ], algerTheniaTemplate, 'AT')
      },
      {
        name: 'الثنية → الجزائر',
        stations: [
            { name: 'الثنية', lat: 36.725, lon: 3.555 }, { name: 'تيجلابين', lat: 36.741, lon: 3.541 }, { name: 'بومرداس', lat: 36.764, lon: 3.475 }, { name: 'قورصو', lat: 36.758, lon: 3.447 }, { name: 'بودواو', lat: 36.732, lon: 3.411 },
            { name: 'رغاية', lat: 36.745, lon: 3.344 }, { name: 'رغاية صناعية', lat: 36.755, lon: 3.333 }, { name: 'رويبة صناعية', lat: 36.755, lon: 3.300 }, { name: 'رويبة', lat: 36.738, lon: 3.284 },
            { name: 'الدار البيضاء', lat: 36.716, lon: 3.211 }, { name: 'باب الزوار', lat: 36.723, lon: 3.179 }, { name: 'وادي السمار', lat: 36.719, lon: 3.151 }, { name: 'الحراش', lat: 36.722, lon: 3.132 },
            { name: 'خروبة', lat: 36.741, lon: 3.107 }, { name: 'حسين داي', lat: 36.749, lon: 3.090 }, { name: 'الورشات', lat: 36.762, lon: 3.072 }, { name: 'آغا', lat: 36.769, lon: 3.060 }, { name: 'الجزائر', lat: 36.776, lon: 3.060 }
        ],
        trips: createTrips([
            {startTime: '05:40', notes: '[1]'}, {startTime: '06:00', notes: '[*]'}, {startTime: '06:20', notes: '[1]'}, {startTime: '06:40', notes: '[*]'}, {startTime: '07:00', notes: '[1]'},
            {startTime: '07:20', notes: '[*]'}, {startTime: '07:40', notes: '[1]'}, {startTime: '08:00', notes: '[*]'}, {startTime: '08:30', notes: '[1]'}, {startTime: '09:00', notes: '[*]'},
            {startTime: '09:45', notes: '[*]'}, {startTime: '10:30', notes: '[*]'}, {startTime: '11:15', notes: '[*]'}, {startTime: '12:00', notes: '[*]'}, {startTime: '12:45', notes: '[*]'},
            {startTime: '13:30', notes: '[*]'}, {startTime: '14:15', notes: '[*]'}, {startTime: '15:00', notes: '[*]'}, {startTime: '15:30', notes: '[1]'}, {startTime: '16:00', notes: '[*]'},
            {startTime: '16:25', notes: '[1]'}, {startTime: '16:50', notes: '[*]'}, {startTime: '17:15', notes: '[1]'}, {startTime: '17:45', notes: '[*]'}, {startTime: '18:15', notes: '[*]'},
            {startTime: '19:00', notes: '[*]'}, {startTime: '20:00', notes: '[*]'}
        ], theniaAlgerTemplate, 'TA')
      }
    ]
  },
  // الخط 4: آغا - المطار (Hourly Service)
  {
    id: 'agha-airport',
    name: 'آغا - المطار الدولي',
    color: '#60A5FA', // Lighter Blue
    directions: [
      {
        name: 'آغا → مطار هواري بومدين',
        stations: [ { name: 'آغا', lat: 36.769, lon: 3.060, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.PARKING, StationAmenity.RESTROOMS] }, { name: 'الحراش', lat: 36.722, lon: 3.132, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.RESTROOMS] }, { name: 'باب الزوار', lat: 36.723, lon: 3.179, amenities: [StationAmenity.TICKET_OFFICE] }, { name: 'مطار هواري بومدين', lat: 36.694, lon: 3.215, amenities: [StationAmenity.TICKET_OFFICE, StationAmenity.CAFE, StationAmenity.WIFI, StationAmenity.RESTROOMS, StationAmenity.ACCESSIBILITY] } ],
        trips: [
            { trainNumber: 'AP-501', notes: '[*]', times: ['05:00', '05:09', '05:16', '05:20'] },
            { trainNumber: 'AP-503', notes: '[*]', times: ['06:00', '06:09', '06:16', '06:20'] },
            { trainNumber: 'AP-505', notes: '[*]', times: ['07:00', '07:09', '07:16', '07:20'] },
            { trainNumber: 'AP-507', notes: '[*]', times: ['08:00', '08:09', '08:16', '08:20'] },
            { trainNumber: 'AP-509', notes: '[*]', times: ['09:00', '09:09', '09:16', '09:20'] },
            { trainNumber: 'AP-511', notes: '[*]', times: ['10:00', '10:09', '10:16', '10:20'] },
            { trainNumber: 'AP-513', notes: '[*]', times: ['11:00', '11:09', '11:16', '11:20'] },
            { trainNumber: 'AP-515', notes: '[*]', times: ['12:00', '12:09', '12:16', '12:20'] },
            { trainNumber: 'AP-517', notes: '[*]', times: ['13:00', '13:09', '13:16', '13:20'] },
            { trainNumber: 'AP-519', notes: '[*]', times: ['14:00', '14:09', '14:16', '14:20'] },
            { trainNumber: 'AP-521', notes: '[*]', times: ['15:00', '15:09', '15:16', '15:20'] },
            { trainNumber: 'AP-523', notes: '[*]', times: ['16:00', '16:09', '16:16', '16:20'] },
            { trainNumber: 'AP-525', notes: '[*]', times: ['17:00', '17:09', '17:16', '17:20'] },
            { trainNumber: 'AP-527', notes: '[*]', times: ['18:00', '18:09', '18:16', '18:20'] },
            { trainNumber: 'AP-529', notes: '[*]', times: ['19:00', '19:09', '19:16', '19:20'] },
            { trainNumber: 'AP-531', notes: '[*]', times: ['20:00', '20:09', '20:16', '20:20'] },
            { trainNumber: 'AP-533', notes: '[*]', times: ['21:00', '21:09', '21:16', '21:20'] },
        ]
      },
      {
        name: 'مطار هواري بومدين → آغا',
        stations: [ { name: 'مطار هواري بومدين', lat: 36.694, lon: 3.215 }, { name: 'باب الزوار', lat: 36.723, lon: 3.179 }, { name: 'الحراش', lat: 36.722, lon: 3.132 }, { name: 'آغا', lat: 36.769, lon: 3.060 } ],
        trips: [
            { trainNumber: 'AP-502', notes: '[*]', times: ['05:30', '05:34', '05:41', '05:50'] },
            { trainNumber: 'AP-504', notes: '[*]', times: ['06:30', '06:34', '06:41', '06:50'] },
            { trainNumber: 'AP-506', notes: '[*]', times: ['07:30', '07:34', '07:41', '07:50'] },
            { trainNumber: 'AP-508', notes: '[*]', times: ['08:30', '08:34', '08:41', '08:50'] },
            { trainNumber: 'AP-510', notes: '[*]', times: ['09:30', '09:34', '09:41', '09:50'] },
            { trainNumber: 'AP-512', notes: '[*]', times: ['10:30', '10:34', '10:41', '10:50'] },
            { trainNumber: 'AP-514', notes: '[*]', times: ['11:30', '11:34', '11:41', '11:50'] },
            { trainNumber: 'AP-516', notes: '[*]', times: ['12:30', '12:34', '12:41', '12:50'] },
            { trainNumber: 'AP-518', notes: '[*]', times: ['13:30', '13:34', '13:41', '13:50'] },
            { trainNumber: 'AP-520', notes: '[*]', times: ['14:30', '14:34', '14:41', '14:50'] },
            { trainNumber: 'AP-522', notes: '[*]', times: ['15:30', '15:34', '15:41', '15:50'] },
            { trainNumber: 'AP-524', notes: '[*]', times: ['16:30', '16:34', '16:41', '16:50'] },
            { trainNumber: 'AP-526', notes: '[*]', times: ['17:30', '17:34', '17:41', '17:50'] },
            { trainNumber: 'AP-528', notes: '[*]', times: ['18:30', '18:34', '18:41', '18:50'] },
            { trainNumber: 'AP-530', notes: '[*]', times: ['19:30', '19:34', '19:41', '19:50'] },
            { trainNumber: 'AP-532', notes: '[*]', times: ['20:30', '20:34', '20:41', '20:50'] },
            { trainNumber: 'AP-534', notes: '[*]', times: ['21:30', '21:34', '21:41', '21:50'] },
        ]
      }
    ]
  },
  // الخط 5: آغا - واد عيسي (Regional)
  {
    id: 'agha-ouedaissi',
    name: 'آغا - واد عيسي',
    color: '#EF4444', // Red
    directions: [
      {
        name: 'آغا → واد عيسي',
        stations: [
          { name: 'آغا', lat: 36.769, lon: 3.060 }, { name: 'الحراش', lat: 36.722, lon: 3.132 }, { name: 'الدار البيضاء', lat: 36.716, lon: 3.211 }, { name: 'رويبة', lat: 36.738, lon: 3.284 },
          { name: 'رغاية', lat: 36.745, lon: 3.344 }, { name: 'بومرداس', lat: 36.764, lon: 3.475 }, { name: 'الثنية', lat: 36.725, lon: 3.555 }, { name: 'سي مصطفى', lat: 36.751, lon: 3.630 },
          { name: 'يسر', lat: 36.769, lon: 3.666 }, { name: 'برج منايل', lat: 36.764, lon: 3.722 }, { name: 'ناصرية', lat: 36.752, lon: 3.829 }, { name: 'تادمايت', lat: 36.740, lon: 3.903 },
          { name: 'دراع بن خدة', lat: 36.736, lon: 3.963 }, { name: 'بوخالفة', lat: 36.722, lon: 4.020 }, { name: 'تيزي وزو', lat: 36.715, lon: 4.048 }, { name: 'كاف النعجة', lat: 36.702, lon: 4.067 },
          { name: 'واد عيسى-جامعة', lat: 36.691, lon: 4.089 }, { name: 'واد عيسى', lat: 36.687, lon: 4.095 }
        ],
        trips: createTrips([
            {startTime: '05:30', notes: '[1]'}, {startTime: '06:50', notes: '[*]'}, {startTime: '08:30', notes: '[1]'}, {startTime: '11:30', notes: '[*]'},
            {startTime: '14:30', notes: '[1]'}, {startTime: '16:10', notes: '[*]'}, {startTime: '17:30', notes: '[1]'}, {startTime: '18:40', notes: '[*]'}
        ], aghaOuedAissiTemplate, 'AO')
      },
      {
        name: 'واد عيسي → آغا',
        stations: [
          { name: 'واد عيسى', lat: 36.687, lon: 4.095 }, { name: 'واد عيسى-جامعة', lat: 36.691, lon: 4.089 }, { name: 'كاف النعجة', lat: 36.702, lon: 4.067 }, { name: 'تيزي وزو', lat: 36.715, lon: 4.048 },
          { name: 'بوخالفة', lat: 36.722, lon: 4.020 }, { name: 'دراع بن خدة', lat: 36.736, lon: 3.963 }, { name: 'تادمايت', lat: 36.740, lon: 3.903 }, { name: 'ناصرية', lat: 36.752, lon: 3.829 },
          { name: 'برج منايل', lat: 36.764, lon: 3.722 }, { name: 'يسر', lat: 36.769, lon: 3.666 }, { name: 'سي مصطفى', lat: 36.751, lon: 3.630 }, { name: 'الثنية', lat: 36.725, lon: 3.555 },
          { name: 'بومرداس', lat: 36.764, lon: 3.475 }, { name: 'رغاية', lat: 36.745, lon: 3.344 }, { name: 'رويبة', lat: 36.738, lon: 3.284 }, { name: 'الدار البيضاء', lat: 36.716, lon: 3.211 },
          { name: 'الحراش', lat: 36.722, lon: 3.132 }, { name: 'آغا', lat: 36.769, lon: 3.060 }
        ],
        trips: createTrips([
            {startTime: '05:20', notes: '[1]'}, {startTime: '06:30', notes: '[*]'}, {startTime: '07:50', notes: '[1]'}, {startTime: '12:30', notes: '[*]'},
            {startTime: '14:00', notes: '[1]'}, {startTime: '15:30', notes: '[*]'}, {startTime: '16:50', notes: '[1]'}, {startTime: '17:50', notes: '[*]'}
        ], ouedAissiAghaTemplate, 'OA')
      }
    ]
  },
];
