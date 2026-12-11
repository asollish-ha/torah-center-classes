// Each subject owns a colour, used for its tile, chip and page header.
export const SUBJECT_COLORS = {
  Parsha: ["#F5A524", "#FFF1D6", "#8A5A00"],
  Halacha: ["#4F6BED", "#E8ECFF", "#2B43B8"],
  History: ["#2E9BD6", "#E0F2FC", "#12628F"],
  Holidays: ["#F2645A", "#FFE8E5", "#B2362D"],
  Prayer: ["#E85D9B", "#FFE6F1", "#A92C66"],
  Ethics: ["#7BB63A", "#EBF5DD", "#4A7A17"],
  Kabbalah: ["#8B6CF0", "#EFE9FF", "#5B3FD1"],
  Israel: ["#1FB58F", "#DDF6EE", "#0C7A5E"],
  Relationships: ["#F0883E", "#FFEBDB", "#A8531A"],
  Community: ["#2FA3A3", "#DDF3F3", "#157272"],
};
export function subjectColor(name) {
  return SUBJECT_COLORS[name] || ["#5B6B85", "#EAEEF4", "#3B4A63"];
}
