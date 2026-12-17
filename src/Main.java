
import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.web.WebView;
import javafx.stage.Stage;
import javafx.concurrent.Worker;
import java.io.File;

public class Main extends Application {
    public void start(Stage stage) {
        WebView web = new WebView();

        File html = new File("src/index.html");

        web.getEngine().getLoadWorker().stateProperty().addListener(
            (obs, oldState, newState) -> {
                System.out.println("HTML Load: " + newState);

                if (newState == Worker.State.FAILED) {
                    System.out.println(
                        web.getEngine().getLoadWorker().getException()
                    );
                }
            }
        );

        web.getEngine().load(html.toURI().toString());

        stage.setScene(new Scene(web));
        stage.setTitle("HTML Viewer");
        stage.setMaximized(true);
        stage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}
