"""Relay CDP over inherited anonymous pipes. Does not listen on a TCP port."""
import sys, msvcrt, os, subprocess, threading
rd, tx = os.pipe()
rx, wr = os.pipe()
handles = [msvcrt.get_osfhandle(i) for i in (rd, wr)]
for handle in handles:
    os.set_handle_inheritable(handle, True)
si = subprocess.STARTUPINFO()
si.lpAttributeList = {"handle_list": handles}
pipes = "--remote-debugging-io-pipes=" + ",".join(map(str, handles))
process = subprocess.Popen([sys.argv[1], pipes] + sys.argv[2:], startupinfo=si, close_fds=True,
                           creationflags=subprocess.CREATE_NO_WINDOW)
os.close(rd)
os.close(wr)
def relay(src, dest):
    try:
        while data := os.read(src,65536):
            while data:
                data = data[os.write(dest,data):]
    except OSError:
        pass
    finally:
        if dest == tx:
            os.close(dest)
threading.Thread(target=relay,args=(0,tx),daemon=True).start()
relay(rx,1)
sys.exit(process.wait())
