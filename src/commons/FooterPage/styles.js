import Colors from "@/configs/Colors";
import { makeStyles } from "@mui/styles";

const useStyles = makeStyles((theme) => ({
  footer: {
    backgroundColor: Colors.Primary,
    color: "#ffffff",
    padding: "8px 0",
    position: "fixed",
    bottom: 0,
    left: 0,
    width: "100%",
    zIndex: 1100,
  },
  title: {
    marginBottom: "16px",
  },
  bottomText: {
    marginTop: "16px",
  },
}));

export default useStyles;
