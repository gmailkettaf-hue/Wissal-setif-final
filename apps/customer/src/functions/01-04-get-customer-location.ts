export type CustomerLocation = {
  latitude: number;
  longitude: number;
  accuracy: number;
};

export function getCustomerLocation(): Promise<CustomerLocation> {
  if (!("geolocation" in navigator)) {
    return Promise.reject(new Error("تحديد الموقع غير مدعوم في هذا الجهاز."));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
      }),
      (error) => {
        const messages: Record<number, string> = {
          1: "لم تسمح بالوصول إلى موقعك.",
          2: "تعذر تحديد موقعك حالياً.",
          3: "انتهت مهلة تحديد الموقع.",
        };
        reject(new Error(messages[error.code] ?? "تعذر تحديد موقع العميل."));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}
