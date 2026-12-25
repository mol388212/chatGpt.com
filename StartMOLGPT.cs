using System;
using System.Diagnostics;
using System.IO;

class StartMOLGPT
{
    static void Main()
    {
        string folder = @"C:\Users\protTEH\Desktop\molgptt";

        Process.Start(new ProcessStartInfo
        {
            FileName = Path.Combine(folder, "MOLGPTServer.exe"),
            WorkingDirectory = folder,
            UseShellExecute = false,
            CreateNoWindow = true
        });
    }
}