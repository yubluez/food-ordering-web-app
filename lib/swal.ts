import Swal from "sweetalert2";

export const appSwal = Swal.mixin({
  confirmButtonColor: "#991b1b",
  confirmButtonText: "ตกลง",
  customClass: {
    popup: "!rounded-3xl !p-6",
    title: "!text-xl !font-extrabold !text-stone-900",
    htmlContainer: "!text-sm !text-stone-600",
    confirmButton: "!rounded-xl !font-bold !px-6 !py-2.5 !cursor-pointer",
    cancelButton: "!rounded-xl !font-bold !px-6 !py-2.5 !cursor-pointer",
  },
});
