// Ensure API_ROOT always resolves to something usable in local dev
let API_ROOT = process.env.NEXT_PUBLIC_API_URL;
if (!API_ROOT) {
  // Fallback to local backend default
  API_ROOT = "http://localhost:8000/api";
}

const API = {
  AUTH: {
    LOGIN: `${API_ROOT}/accounts/login/`,
    SIGNUP: `${API_ROOT}/accounts/register/phone/`,
    ACCOUNT_INFO: `${API_ROOT}/accounts/me/`,
    TOKEN_REFRESH: `${API_ROOT}/accounts/token/refresh/`,
    LIST_USER: `${API_ROOT}/accounts/user/`,
    LIST_STUDENT: `${API_ROOT}/accounts/user/list_student/`,
  },
  ROOM: {
    LIST_ROOM: `${API_ROOT}/accounts/rooms/`,
  },
  MESSAGE: {
    LIST_MESSAGES: `${API_ROOT}/accounts/messages/`,
    LIST_DIRECT_MESSAGES: `${API_ROOT}/accounts/direct_messages/`,
  },
  FRIENDSHIP: {
    REQUEST_FRIEND: `${API_ROOT}/accounts/friendship/`,
    FRIENDS_LIST: `${API_ROOT}/accounts/friendship/friends_list/`,
  },
  CLASS: {
    LEVELS: `${API_ROOT}/accounts/class_level/`,
    NAMES: `${API_ROOT}/accounts/class_name/`,
    CREATE_LEVEL: `${API_ROOT}/accounts/class_level/`,
    CREATE_NAME: `${API_ROOT}/accounts/class_name/`,
    ADD_STUDENT: `${API_ROOT}/accounts/add_student_to_class/`,
    CLASS_LIST: `${API_ROOT}/accounts/class_list/`,
  },
  SUBJECT: {
    LIST: `${API_ROOT}/accounts/subjects/`,
    CREATE: `${API_ROOT}/accounts/subjects/create/`,
    DETAIL: (id) => `${API_ROOT}/accounts/subjects/${id}/`,
  },
  SUBJECT_SCORE: {
    CREATE: `${API_ROOT}/accounts/subject_score/create_update/`,
    LIST: `${API_ROOT}/accounts/subject_score/`,
  },
  SUBJECT_REPORT: {
    LIST: `${API_ROOT}/accounts/subject_report/`,
  },
  SEMESTER_REPORT: {
    LIST: `${API_ROOT}/accounts/semester_report/`,
  },
  SETTING: {
    SYSTEM: `${API_ROOT}/accounts/system_setting/`,
  },
  IMAGE_PROCESSING: {
    GRAYSCALE: `${API_ROOT}/image-processing/grayscale/`,
    NEGATIVE: `${API_ROOT}/image-processing/negative/`,
    BRIGHTNESS_CONTRAST: `${API_ROOT}/image-processing/brightness-contrast/`,
    HSV_CHANNELS: `${API_ROOT}/image-processing/hsv-channels/`,
    HISTOGRAM_EQUALIZATION: `${API_ROOT}/image-processing/histogram-equalization/`,
    MULTIPLE_EFFECTS: `${API_ROOT}/image-processing/multiple-effects/`,
    DOWNLOAD: `${API_ROOT}/image-processing/download/`,
    COLOR_ANALYSIS: `${API_ROOT}/image-processing/color-analysis/`,
  },
  QLVT: {
    CHI_NHANH: `${API_ROOT}/qlvt/chinhanh/`,
    NHAN_VIEN: `${API_ROOT}/qlvt/nhanvien/`,
    KHO: `${API_ROOT}/qlvt/kho/`,
    VAT_TU: `${API_ROOT}/qlvt/vattu/`,
    DAT_HANG: `${API_ROOT}/qlvt/dathang/`,
    DAT_HANG_DETAILS: (id) => `${API_ROOT}/qlvt/dathang/${id}/details/`,
    PHIEU_NHAP: `${API_ROOT}/qlvt/phieunhap/`,
    PHIEU_NHAP_DETAILS: (id) => `${API_ROOT}/qlvt/phieunhap/${id}/details/`,
    PHIEU_XUAT: `${API_ROOT}/qlvt/phieuxuat/`,
    PHIEU_XUAT_DETAILS: (id) => `${API_ROOT}/qlvt/phieuxuat/${id}/details/`,
    HEALTH_STATUS: `${API_ROOT}/qlvt/health/status/`,
    SET_BRANCH: `${API_ROOT}/qlvt/health/set-branch/`,
  },
};

export default API;
